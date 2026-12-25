const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PointTransaction = sequelize.define(
  'PointTransaction',
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    member_card_id: { type: DataTypes.BIGINT, allowNull: false },
    store_id: { type: DataTypes.BIGINT, allowNull: false },
    receipt_note: { type: DataTypes.STRING(150), allowNull: true },
    transaction_amount: { type: DataTypes.INTEGER, allowNull: false },
    points_earned: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    tableName: 'point_transactions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

module.exports = PointTransaction;