const express = require('express');
const { Op } = require('sequelize');
const { Task, User, Project } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/dashboard', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];  // YYYY-MM-DD format

   
    const [totalTasks, todoTasks, inProgressTasks, doneTasks, overdueTasks, myTasks] = await Promise.all([
      Task.count(),
      Task.count({ where: { status: 'todo' } }),
      Task.count({ where: { status: 'in_progress' } }),
      Task.count({ where: { status: 'done' } }),

      Task.count({
        where: {
          dueDate: { [Op.lt]: today },  
          status: { [Op.ne]: 'done' }   
        }
      }),
      
      Task.findAll({
        where: { assignedTo: req.user.id, status: { [Op.ne]: 'done' } },
        include: [
          { model: Project, as: 'project', attributes: ['id', 'name'] }
        ],
        limit: 5,
        order: [['dueDate', 'ASC']]
      })
    ]);

    res.json({
      stats: { totalTasks, todoTasks, inProgressTasks, doneTasks, overdueTasks },
      myTasks
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// ─── GET ALL TASKS ────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { status, priority, projectId, assignedTo } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (projectId) where.projectId = projectId;
    if (assignedTo === 'me') where.assignedTo = req.user.id;
    else if (assignedTo) where.assignedTo = assignedTo;

    const tasks = await Task.findAll({
      where,
      include: [
        { model: Project, as: 'project', attributes: ['id', 'name'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name'] }
      ],
      order: [
        ['priority', 'DESC'],    // high → medium → low
        ['dueDate', 'ASC'],      // earliest due first
        ['createdAt', 'DESC']
      ]
    });

    res.json({ tasks });

  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// ─── CREATE TASK ──────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, projectId, assignedTo } = req.body;

    // Validation
    if (!title || !projectId) {
      return res.status(400).json({ error: 'Title and projectId are required' });
    }

    // Verify project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Members can only assign tasks to themselves; admins can assign to anyone
    let taskAssignee = assignedTo;
    if (req.user.role !== 'admin' && assignedTo && assignedTo != req.user.id) {
      return res.status(403).json({ error: 'Members can only assign tasks to themselves' });
    }

    const task = await Task.create({
      title, description, status, priority, dueDate,
      projectId,
      assignedTo: taskAssignee,
      createdBy: req.user.id
    });

    // Return task with relations
    const taskWithDetails = await Task.findByPk(task.id, {
      include: [
        { model: Project, as: 'project', attributes: ['id', 'name'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] }
      ]
    });

    res.status(201).json({ message: 'Task created', task: taskWithDetails });

  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ error: error.errors.map(e => e.message).join(', ') });
    }
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// ─── UPDATE TASK ──────────────────────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Permission check:
    // - Admin: can update anything
    // - Member: can only update tasks assigned to them or created by them
    const isAdmin = req.user.role === 'admin';
    const isAssignee = task.assignedTo === req.user.id;
    const isCreator = task.createdBy === req.user.id;

    if (!isAdmin && !isAssignee && !isCreator) {
      return res.status(403).json({ error: 'You do not have permission to update this task' });
    }

    // Members can only change status (not reassign tasks)
    const { title, description, status, priority, dueDate, assignedTo } = req.body;
    
    const updateData = { status };  // Everyone can update status
    if (isAdmin) {
      // Admins can update everything
      Object.assign(updateData, { title, description, priority, dueDate, assignedTo });
    }

    await task.update(updateData);

    const updatedTask = await Task.findByPk(task.id, {
      include: [
        { model: Project, as: 'project', attributes: ['id', 'name'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] }
      ]
    });

    res.json({ message: 'Task updated', task: updatedTask });

  } catch (error) {
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// ─── DELETE TASK ──────────────────────────────────────────────────────────────
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    await task.destroy();
    res.json({ message: 'Task deleted' });

  } catch (error) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
