const User = require("../model/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { hashedPassword, comparePassword } = require('../helper/hashedPassword');
const sendEmailVerivicationOTP = require('../helper/sendEmail');
const EmailVerifyModel=require('../model/otpModel');
const transporter = require('../config/emailConfig');


class EjsController {
  async registerViews(req, res) {
    //console.log('ppp');
    try {
      res.render("register", {
        title: "Register Page",
      });
    } catch (error) {
      console.log(error);
    }
  }

  // async registerCreate(req, res) {
  //   try {
  //     const user = new User({
  //       name: req.body.name,
  //       email: req.body.email,
  //       phone: req.body.phone,
  //       password: bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(10)),
  //     });
  //     const result = await user.save();
  //     console.log("data", result);

  //     if (result) {
  //       console.log("register successfully");

  //       res.redirect("/user/login");
  //     } else {
  //       console.log("register failed");

  //       res.redirect("/user/register");
  //     }
  //   } catch (err) {
  //     console.log(err);
  //   }
  // }
   async registerCreate(req, res) {
        //console.log(req.body);

        try {
            const { name, email, password, phone } = req.body;
            if (!name || !email || !password || !phone) {
                return res.status(400).json({ message: "All fields are required" })
            }
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: "User already exists" })
            }
            const hashpassword = await hashedPassword(password)
            const userdata = new User({
                name,
                email,
                password: hashpassword,
                phone
            })
            const user = await userdata.save();
            sendEmailVerivicationOTP(req,user)
            return res.status(201).render("verifyotp",{
                message: "User registered successfully and send otp please verify your email",
                email: user.email
            })

        } catch (error) {
            console.log('error', error.message);

            return res.status(500).json({ message: "Internal server error" })

        }
    }
  async loginViews(req, res) {
    try {
      res.render("login", {
        title: "login Page",
      });
    } catch (error) {
      console.log(error);
    }
  }


  async loginCreate(req, res) {
    try {
      // Get user input
      const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ message: "All fields are required" })
            }
            const existingUser = await User.findOne({ email });
            console.log('existingUser', existingUser);
            if (!existingUser) {
                return res.status(400).json({ message: "Email doesn`t exist" })
            }
            if(!existingUser.is_verified){
                sendEmailVerivicationOTP(req, existingUser);
                return res.status(400).render("verifyotp",
                  { message: "Please verify your email to login", 
                    email: existingUser.email
                  })
            }

            const isMatch = await comparePassword(password, existingUser.password)
            if (!isMatch) {
                return res.status(400).json({ message: "Invalid credentials" })
            }
            const token = jwt.sign({
                _id: existingUser._id,
                name: existingUser.name,
                email: existingUser.email,
                phone: existingUser.phone,
            }, process.env.JWT_SECRET, { expiresIn: '15m' })

            return res.status(200).render("dashboard",{
                message: "User logged in successfully",
                token: token,
                user: {
                    name: existingUser.name,
                    email: existingUser.email,
                    phone: existingUser.phone,
                }
            });
            
    } catch (err) {
      console.log(err);
    }
  }


async verifyEmail(req, res){
    try {
            const { email, otp } = req.body;
            // Check if all required fields are provided
            if (!email || !otp) {
                return res.status(400).json({ status: false, message: "All fields are required" });
            }
            const existingUser = await User.findOne({ email });

            // Check if email doesn't exists
            if (!existingUser) {
                return res.status(404).json({ status: "failed", message: "Email doesn't exists" });
            }

            // Check if email is already verified
            if (existingUser.is_verified) {
                return res.status(400).json({ status: false, message: "Email is already verified" });
            }
            // Check if there is a matching email verification OTP
            const emailVerification = await EmailVerifyModel.findOne({ userId: existingUser._id, otp });
            if (!emailVerification) {
                if (!existingUser.is_verified) {
                    // console.log(existingUser);
                    await sendEmailVerivicationOTP(req, existingUser);
                    return res.status(400).json({ status: false, message: "Invalid OTP, new OTP sent to your email" });
                }
                return res.status(400).json({ status: false, message: "Invalid OTP" });
            }
            // Check if OTP is expired
            const currentTime = new Date();
            // 15 * 60 * 1000 calculates the expiration period in milliseconds(15 minutes).
            const expirationTime = new Date(emailVerification.createdAt.getTime() + 15 * 60 * 1000);
            if (currentTime > expirationTime) {
                // OTP expired, send new OTP
                await sendEmailVerivicationOTP(req, existingUser);
                return res.status(400).json({ status: "failed", message: "OTP expired, new OTP sent to your email" });
            }
            // OTP is valid and not expired, mark email as verified
            existingUser.is_verified = true;
            await existingUser.save();

            // Delete email verification document
            await EmailVerifyModel.deleteMany({ userId: existingUser._id });
            return res.status(200).render("dashboard",
              { status: true, 
                message: "Email verified successfully",
                user:existingUser
              });


        } catch (error) {
            console.error(error);
            res.status(500).json({ status: false, message: "Unable to verify email, please try again later" });
        }

}  


  async userDashboard(req, res) {
    try {
      res.render("dashboard", {
        title: "Dashboard Page",
        user: req.user
      });
    } catch (error) {
      console.log(error);
    }
  }

  async userLogout(req,res){
    try{
        res.clearCookie('userToken')
        return res.redirect('/user/login')

    }catch(error){
        console.log(error);
    }

  }

  async resetPasswordView(req, res) {
    try {
      res.render("forgotPassword", {
        title: "Forgotpassword Page"
      });
    } catch (error) {
      console.log(error);
    }
  }
      async resetPasswordLink(req, res) {
           //console.log(req.body);
        try {
            const { email } = req.body;
            if (!email) {
                return res.status(400).json({ status: false, message: "Email field is required" });
            }
            const user = await User.findOne({ email });
            if (!user) {
                return res.status(404).json({ status: false, message: "Email doesn't exist" });
            }
            // Generate token for password reset
            const secret = user._id + process.env.JWT_SECRET_KEY;
            const token = jwt.sign({ userID: user._id }, secret, { expiresIn: '20m' });
            // Reset Link and this link generate by frontend developer
            const resetLink = `${process.env.FRONTEND_HOST}/api/reset-password/${user._id}/${token}`;
            //console.log(resetLink);
            // Send password reset email  
            await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: user.email,
                subject: "Password Reset Link",
                html: `<p>Hello ${user.name},</p><p>Please <a href="${resetLink}">Click here</a> to reset your password.</p>`
            });
            // Send success response
            res.status(200).json({ status: true, message: "Password reset email sent. Please check your email." });

        } catch (error) {
            console.log(error);
            res.status(500).json({ status: false, message: "Unable to send password reset email. Please try again later." });

        }

    }


    async resetPassword(req, res) {
        try {
            const { password, confirm_password } = req.body;
            const { id, token } = req.params;
            const user = await User.findById(id);
            if (!user) {
                return res.status(500).json({ status: false, message: "User not found" });
            }
            // Validate token check 
            const new_secret = user._id + process.env.JWT_SECRET_KEY;
            jwt.verify(token, new_secret);

            if (!password || !confirm_password) {
                return res.status(400).json({ status: false, message: "New Password and Confirm New Password are required" });
            }

            if (password !== confirm_password) {
                return res.status(StatusCode.BAD_REQUEST).json({ status: false, message: "New Password and Confirm New Password don't match" });
            }
            // Generate salt and hash new password
            const salt = await bcrypt.genSalt(10);
            const newHashPassword = await bcrypt.hash(password, salt);

            // Update user's password
            await User.findByIdAndUpdate(user._id, { $set: { password: newHashPassword } });

            // Send success response
            res.status(200).json({ status: "success", message: "Password reset successfully" });

        } catch (error) {
            return res.status(500).json({ status: "failed", message: "Unable to reset password. Please try again later." });
        }
    }

    async updatePassword(req, res) {
        try {
            const user_id = req.body.user_id;
            const { password } = req.body;
            if (!password) {
                return res.status(400).json({
                    message: 'Password is required'
                });
            }
            const userdata = await User.findOne({ _id: user_id });
            if (userdata) {
                const newPassword = await hashedPassword(password);
                const updateuser = await User.findOneAndUpdate({ _id: user_id },
                    {
                        $set: {
                            password: newPassword
                        }
                    });
                res.status(200).json({
                    message: 'Password updated successfully',

                });
            } else {
                res.status(400).json({
                    message: 'password not updated'
                });
            }

        } catch (err) {
            res.status(400).json({
                message: err.message
            });
        }


    }
}

module.exports = new EjsController();
