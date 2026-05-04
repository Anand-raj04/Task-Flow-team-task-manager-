
const express = require('express');
const { Project, Task, User } = require('../models');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();


router.use(authenticate);


router.get('/', async (req, res) => {
  try {
    const projects = await Project.findAll({
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'name', 'email']  
        }
      ],
      order: [['createdAt', 'DESC']]  // Newest first
    });

    // Add task count to each project
    const projectsWithCount = await Promise.all(
      projects.map(async (project) => {
        const taskCount = await Task.count({ where: { projectId: project.id } });
        const completedCount = await Task.count({ where: { projectId: project.id, status: 'done' } });
        return {
          ...project.toJSON(),
          taskCount,
          completedCount
        };
      })
    );

    res.json({ projects: projectsWithCount });

  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// ─── CREATE PROJECT ───────────────────────────────────────────────────────────
// Only admins can create projects
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const project = await Project.create({
      name,
      description,
      createdBy: req.user.id   
    });

    // Fetch with creator info
    const projectWithCreator = await Project.findByPk(project.id, {
      include: [{ model: User, as: 'creator', attributes: ['id', 'name', 'email'] }]
    });

    res.status(201).json({ message: 'Project created', project: projectWithCreator });

  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ error: error.errors.map(e => e.message).join(', ') });
    }
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// ─── GET SINGLE PROJECT ───────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] },
        {
          model: Task,
          as: 'tasks',
          include: [
            { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
            { model: User, as: 'creator', attributes: ['id', 'name'] }
          ]
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({ project });

  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// ─── UPDATE PROJECT ───────────────────────────────────────────────────────────
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const { name, description, status } = req.body;

    await project.update({ name, description, status });

    res.json({ message: 'Project updated', project });

  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ error: error.errors.map(e => e.message).join(', ') });
    }
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// ─── DELETE PROJECT ───────────────────────────────────────────────────────────
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Deletes associated tasks too (cascade)
    await Task.destroy({ where: { projectId: project.id } });
    await project.destroy();

    res.json({ message: 'Project deleted successfully' });

  } catch (error) {
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

module.exports = router;
