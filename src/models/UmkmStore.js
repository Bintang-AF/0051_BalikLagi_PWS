const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const UmkmStore = sequelize.define(
  'UmkmStore',
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    owner_id: { type: DataTypes.BIGINT, allowNull: false },
    name: { type: DataTypes.STRING(150), allowNull: false },
    category: { type: DataTypes.STRING(80), allowNull: false },
    address: { type: DataTypes.TEXT, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    min_spend_amount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10000 },
    points_per_spend: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
  },
  {
    tableName: 'umkm_stores',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

module.exports = UmkmStore;