const Task = require("../models/Task");

const getDashboardStats = async (req, res, next) => {
  try {
    const baseFilter = req.user.role === "Admin" ? {} : { assignedTo: req.user._id };

    const [totalTasks, byStatus, tasksPerUser, overdueTasks] = await Promise.all([
      Task.countDocuments(baseFilter),
      Task.aggregate([
        { $match: baseFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: baseFilter },
        { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        { $project: { _id: 0, userId: "$user._id", name: "$user.name", email: "$user.email", count: 1 } },
      ]),
      Task.find({ ...baseFilter, dueDate: { $lt: new Date() }, status: { $ne: "Done" } }).countDocuments(),
    ]);

    return res.status(200).json({ totalTasks, byStatus, tasksPerUser, overdueTasks });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getDashboardStats };
