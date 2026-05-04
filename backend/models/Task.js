const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Task = sequelize.define('Task', {
  title: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [3, 200]
    }
  },

  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },

  status: {
    type: DataTypes.ENUM('todo', 'in_progress', 'done'),
    defaultValue: 'todo'
  },

  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    defaultValue: 'medium'
  },

  dueDate: {
    type: DataTypes.DATEONLY,   // Stores only date (YYYY-MM-DD), no time
    allowNull: true
  },

  // Foreign Keys
  projectId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },

  assignedTo: {
    type: DataTypes.INTEGER,    
    allowNull: true             
  },

  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
});

module.exports = Task;
