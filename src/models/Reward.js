const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Reward = sequelize.define(
  'Reward',
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    store_id: { type: DataTypes.BIGINT, allowNull: false },
    title: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    points_required: { type: DataTypes.INTEGER, allowNull: false },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  {
    tableName: 'rewards',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

module.exports = Reward;