const sequelize = require('../config/database');
const User = require('./User');
const RefreshToken = require('./RefreshToken');
const UmkmStore = require('./UmkmStore');
const Reward = require('./Reward');
const MemberCard = require('./MemberCard');
const PointTransaction = require('./PointTransaction');
const RewardRedemption = require('./RewardRedemption');

// User <-> RefreshToken
User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User (ADMIN_UMKM) <-> UmkmStore
User.hasMany(UmkmStore, { foreignKey: 'owner_id', as: 'stores', onDelete: 'CASCADE' });
UmkmStore.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

// UmkmStore <-> Reward
UmkmStore.hasMany(Reward, { foreignKey: 'store_id', as: 'rewards', onDelete: 'CASCADE' });
Reward.belongsTo(UmkmStore, { foreignKey: 'store_id', as: 'store' });

// User (CUSTOMER) & UmkmStore <-> MemberCard
User.hasMany(MemberCard, { foreignKey: 'customer_id', as: 'memberCards', onDelete: 'CASCADE' });
MemberCard.belongsTo(User, { foreignKey: 'customer_id', as: 'customer' });

UmkmStore.hasMany(MemberCard, { foreignKey: 'store_id', as: 'memberCards', onDelete: 'CASCADE' });
MemberCard.belongsTo(UmkmStore, { foreignKey: 'store_id', as: 'store' });

// MemberCard & UmkmStore <-> PointTransaction
MemberCard.hasMany(PointTransaction, { foreignKey: 'member_card_id', as: 'transactions', onDelete: 'CASCADE' });
PointTransaction.belongsTo(MemberCard, { foreignKey: 'member_card_id', as: 'memberCard' });

UmkmStore.hasMany(PointTransaction, { foreignKey: 'store_id', as: 'transactions', onDelete: 'CASCADE' });
PointTransaction.belongsTo(UmkmStore, { foreignKey: 'store_id', as: 'store' });

// MemberCard & Reward <-> RewardRedemption
MemberCard.hasMany(RewardRedemption, { foreignKey: 'member_card_id', as: 'redemptions', onDelete: 'CASCADE' });
RewardRedemption.belongsTo(MemberCard, { foreignKey: 'member_card_id', as: 'memberCard' });

Reward.hasMany(RewardRedemption, { foreignKey: 'reward_id', as: 'redemptions', onDelete: 'CASCADE' });
RewardRedemption.belongsTo(Reward, { foreignKey: 'reward_id', as: 'reward' });

module.exports = {
  sequelize,
  User,
  RefreshToken,
  UmkmStore,
  Reward,
  MemberCard,
  PointTransaction,
  RewardRedemption,
};