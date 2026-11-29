const express = require('express');
const Customer = require('../models/Customer');
const Policy = require('../models/Policy');
const Claim = require('../models/Claim');
const Collection = require('../models/Collection');
const Lead = require('../models/Lead');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', requireRole('owner', 'manager'), async (req, res) => {
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const in30 = new Date(today);
  in30.setDate(today.getDate() + 30);
  const [totalCustomers, totalPolicies, activePolicies, expiredPolicies, renewalsDueThisMonth, collected, policiesByType, policiesByCompany, claimsByStatus, upcomingRenewals, groups, premium, openLeads, renewalProgress] = await Promise.all([
    Customer.countDocuments({ mergedInto: null }),
    Policy.countDocuments(),
    Policy.countDocuments({ status: 'active' }),
    Policy.countDocuments({ status: 'expired' }),
    Policy.countDocuments({ status: 'active', endDate: { $gte: today, $lte: in30 } }),
    Collection.aggregate([{ $match: { status: 'received', date: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Policy.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$type', count: { $sum: 1 }, premium: { $sum: '$premium' } } }, { $sort: { count: -1 } }]),
    Policy.aggregate([{ $match: { status: 'active' } }, { $group: { _id: '$company', count: { $sum: 1 }, premium: { $sum: '$premium' } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
    Claim.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Policy.find({ status: 'active', endDate: { $gte: today, $lte: in30 } }).populate('customerId', 'name phone email').sort({ endDate: 1 }).limit(10),
    Customer.aggregate([{ $match: { groupCode: { $exists: true, $nin: [null, ''] }, mergedInto: null } }, { $group: { _id: '$groupCode' } }, { $count: 'count' }]),
    Policy.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, total: { $sum: '$premium' } } }]),
    Lead.countDocuments({ status: { $in: Lead.OPEN_LEAD_STATUSES } }),
    Policy.aggregate([{ $match: { status: 'active', endDate: { $gte: today, $lte: in30 } } }, { $group: { _id: '$renewalStatus', count: { $sum: 1 } } }]),
  ]);
  res.json({
    success: true,
    data: {
      totalCustomers,
      totalPolicies,
      activePolicies,
      expiredPolicies,
      renewalsDueThisMonth,
      premiumCollectedThisMonth: collected[0]?.total || 0,
      totalPremium: premium[0]?.total || 0,
      totalGroups: groups[0]?.count || 0,
      openLeads,
      policiesByType,
      policiesByCompany,
      claimsByStatus,
      renewalProgress,
      upcomingRenewals,
    },
  });
});

module.exports = router;
