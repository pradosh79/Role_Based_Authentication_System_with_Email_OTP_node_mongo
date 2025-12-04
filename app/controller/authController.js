const User = require('../model/user');
const { hashedPassword, comparePassword } = require('../helper/hashedPassword');
const jwt = require('jsonwebtoken');
class AuthController {
    async Register(req, res) {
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
            const data = await userdata.save();
            return res.status(201).json({
                message: "User registered successfully",
                data: data
            })

        } catch (error) {
            console.log('error', error.message);

            return res.status(500).json({ message: "Internal server error" })

        }
    }

    async Login(req, res) {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ message: "All fields are required" })
            }
            const existingUser = await User.findOne({ email });
            console.log('existingUser', existingUser);
            if (!existingUser) {
                return res.status(400).json({ message: "Email doesn`t exist" })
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
            }, process.env.JWT_SECRET, { expiresIn: '1h' })

            return res.status(200).json({
                message: "User logged in successfully",
                token: token,
                user: {
                    name: existingUser.name,
                    email: existingUser.email,
                    phone: existingUser.phone,
                }
            })

        } catch (error) {
            console.log('error', error.message);
            return res.status(500).json({ message: "Internal server error" })
        }
    }

    async Dashboard(req, res) {
        return res.status(200).json({ message: "Welcome to the dashboard",data:req.user })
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

module.exports = new AuthController();