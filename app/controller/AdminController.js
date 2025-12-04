const User = require("../model/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


class AdminCintroller {

  async dashboard(req, res) {
    try {
      res.render("admin/dashboard", {
        admin: req.admin
      });
    } catch (error) {
      console.log(error);
    }
  }

  async login(req,res){
    try {
      res.render("admin/index", {});
    } catch (error) {
      console.log(error);
    }
  }


 async loginCreate(req, res) {
    try {
      console.log(req.body);
      // Get user input
      const { email, password } = req.body;
      //console.log(req.body);
      // Validate user input
      if (!(email && password)) {
        console.log("All input is required");
        return res.redirect("/admin");
      }
      // Validate if user exist in our database
      const user = await User.findOne({ email });
      console.log(user);
      if (user && user.isAdmin==true && (await bcrypt.compare(password, user.password))) {
        // Create token
        const tokendata = await jwt.sign(
          { user_id: user._id, name: user.name, email: user.email },
          process.env.JWT_SECRET_ADMIN,
          {
            expiresIn: "8h",
          }
        );
        console.log(tokendata);
        if (tokendata) {
          res.cookie("adminToken", tokendata);
          return res.redirect("/admin/dashboard");
        } else {
          console.log("login failed123");
        }
      }
      //console.log("login failed");
      //return res.redirect("/admin");
    } catch (err) {
      console.log(err);
    }
  }

   async adminLogout(req,res){
    try{
        res.clearCookie('adminToken')
        return res.redirect('/admin')

    }catch(error){
        console.log(error);
    }

  }

}

module.exports = new AdminCintroller();
