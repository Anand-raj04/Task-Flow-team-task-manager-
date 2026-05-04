const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Project = sequelize.define('Project', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [3, 100]
    }
  },

  description: {
    type: DataTypes.TEXT,    
    allowNull: true           
  },

  status: {
    type: DataTypes.ENUM('active', 'completed', 'archived'),
    defaultValue: 'active'
  },


  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
});

module.exports = Project;
