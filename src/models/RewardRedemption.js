const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const RewardRedemption = sequelize.define(
  'RewardRedemption',
  {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    member_card_id: { type: DataTypes.BIGINT, allowNull: false },
    reward_id: { type: DataTypes.BIGINT, allowNull: false },
    redeem_code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    points_used: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.ENUM('PENDING', 'COMPLETED', 'REJECTED'),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    redeemed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    verified_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: 'reward_redemptions',
    timestamps: false,
  }
);

module.exports = RewardRedemption;