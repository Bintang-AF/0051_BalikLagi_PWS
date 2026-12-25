const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const MemberCard = sequelize.define(
  'MemberCard',
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    customer_id: { type: DataTypes.BIGINT, allowNull: false },
    store_id: { type: DataTypes.BIGINT, allowNull: false },
    member_code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    points_balance: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
      allowNull: false,
      defaultValue: 'ACTIVE',
    },
    notes: { type: DataTypes.TEXT, allowNull: true },
    joined_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    tableName: 'member_cards',
    timestamps: false,
    indexes: [{ unique: true, fields: ['customer_id', 'store_id'] }],
  }
);

module.exports = MemberCard;