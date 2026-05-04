const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
 
  name: {
    type: DataTypes.STRING,
    allowNull: false,          
    validate: {
      notEmpty: true,         
      len: [2, 50]           
    }
  },

  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,              
    validate: {
      isEmail: true           
    }
  },

  password: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [6, 100]           
    }
  },

  role: {
    type: DataTypes.ENUM('admin', 'member'), 
    defaultValue: 'member'                     
  }
}, {
 
  hooks: {
   
    beforeCreate: async (user) => {
      const salt = await bcrypt.genSalt(10);         
      user.password = await bcrypt.hash(user.password, salt);
    }
  }
});

User.prototype.validatePassword = async function(password) {
  return bcrypt.compare(password, this.password);  
};

User.prototype.toJSON = function() {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

module.exports = User;
