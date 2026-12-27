const jwt = require('jsonwebtoken')

module.exports = (req, res, next)=>{
    try{
    req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
    next()
    } catch (error) {
    res.redirect('/login');
  }
}