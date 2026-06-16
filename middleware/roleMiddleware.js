const authorizeRoles = (...roles) => {

 return (req, res, next) => {

   if (!roles.includes(req.user.role)) {

     return res.status(403).json({
       message: "Access Denied"
     });

   }

   next();
 };
};

module.exports = authorizeRoles;

exports.profile = async (req, res) => {

 const user = await User.findById(
   req.user.userId
 ).select("-password");

 res.json(user);
};

//Admin API
exports.getAllUsers = async (req, res) => {

 const users = await User.find()
   .select("-password");

 res.json(users);
};
