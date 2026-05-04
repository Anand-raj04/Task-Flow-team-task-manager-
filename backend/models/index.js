const sequelize = require('../config/database');
const User = require('./User');
const Project = require('./Project');
const Task = require('./Task');

// A User creates many Projects
User.hasMany(Project, { foreignKey: 'createdBy', as: 'projects' });
Project.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// A Project has many Tasks
Project.hasMany(Task, { foreignKey: 'projectId', as: 'tasks' });
Task.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });

// A User creates many Tasks
User.hasMany(Task, { foreignKey: 'createdBy', as: 'createdTasks' });
Task.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// A User is assigned many Tasks
User.hasMany(Task, { foreignKey: 'assignedTo', as: 'assignedTasks' });
Task.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignee' });

module.exports = { sequelize, User, Project, Task };
