
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const cors = require("cors");
require("dotenv").config();

const User = require("./models/user");
const Post = require("./models/post");

const app = express();
const PORT = process.env.PORT||3000;

// ===============================
// MIDDLEWARE
// ===============================

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));


// ===============================
// POSTS API
// ===============================

// GET ALL POSTS
app.get("/api/posts", async (req, res) => {
    try {
        const posts = await Post.find().sort({ createdAt: -1 });
        res.json(posts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// CREATE A POST
app.post("/api/posts", async (req, res) => {
    try {
        const content = req.body.content;

        if (!content || !content.trim()) {
            return res.status(400).json({
                message: "Post content cannot be empty"
            });
        }

        const newPost = new Post({
            content: content.trim()
        });

        const savedPost = await newPost.save();

        res.status(201).json(savedPost);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// LIKE A POST
app.put("/api/posts/:id/like", async (req, res) => {
    try {
        const post = await Post.findByIdAndUpdate(
            req.params.id,
            { $inc: { likes: 1 } },
            { new: true }
        );

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        res.json(post);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ADD A COMMENT
app.post("/api/posts/:id/comment", async (req, res) => {
    try {
        const text = req.body.text;

        if (!text || !text.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty"
            });
        }

        const post = await Post.findByIdAndUpdate(
            req.params.id,
            {
                $push: {
                    comments: {
                        text: text.trim()
                    }
                }
            },
            { new: true }
        );

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        res.json(post);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ===============================
// USER REGISTRATION
// ===============================

app.post("/api/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const existingUser = await User.findOne({
            $or: [
                { email },
                { username }
            ]
        });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username,
            email,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ===============================
// USER LOGIN
// ===============================

app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({
            $or: [
                { email: username },
                { username: username }
            ]
        });

        if (!user) {
            return res.status(400).json({
                message: "User not found"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: "Incorrect password"
            });
        }

        res.json({
            message: "Login successful!",
            _id: user._id,
            username: user.username,
            email: user.email
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ===============================
// GET ALL REGISTERED USERS
// ===============================

app.get("/api/users", async (req, res) => {
    try {
        const { currentUserId } = req.query;

        let currentUser = null;

        if (currentUserId) {
            if (!mongoose.Types.ObjectId.isValid(currentUserId)) {
                return res.status(400).json({
                    message: "Invalid user ID"
                });
            }

            currentUser = await User.findById(currentUserId);

            if (!currentUser) {
                return res.status(404).json({
                    message: "Current user not found"
                });
            }
        }

        const users = await User.find()
            .select("username followers following");

        const userList = users.map(user => ({
            _id: user._id,
            username: user.username,
            followerCount: (user.followers || []).length,
            followingCount: (user.following || []).length,
            isFollowing: currentUser
                ? (currentUser.following || []).some(
                    id => id.toString() === user._id.toString()
                )
                : false
        }));

        res.json(userList);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ===============================
// FOLLOW A USER
// ===============================

app.put("/api/users/:id/follow", async (req, res) => {
    try {
        const { followerId } = req.body;
        const targetId = req.params.id;

        if (
            !mongoose.Types.ObjectId.isValid(targetId) ||
            !mongoose.Types.ObjectId.isValid(followerId || "")
        ) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (targetId === followerId) {
            return res.status(400).json({
                message: "You cannot follow yourself"
            });
        }

        const userToFollow = await User.findById(targetId);
        const follower = await User.findById(followerId);

        if (!userToFollow || !follower) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (
            (follower.following || []).some(
                id => id.toString() === targetId
            )
        ) {
            return res.status(400).json({
                message: "Already following"
            });
        }

        await User.updateOne(
            { _id: targetId },
            { $addToSet: { followers: follower._id } }
        );

        await User.updateOne(
            { _id: followerId },
            { $addToSet: { following: userToFollow._id } }
        );

        res.json({
            message: "User followed successfully!"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ===============================
// UNFOLLOW A USER
// ===============================

app.put("/api/users/:id/unfollow", async (req, res) => {
    try {
        const { followerId } = req.body;
        const targetId = req.params.id;

        if (
            !mongoose.Types.ObjectId.isValid(targetId) ||
            !mongoose.Types.ObjectId.isValid(followerId || "")
        ) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const userToUnfollow = await User.findById(targetId);
        const follower = await User.findById(followerId);

        if (!userToUnfollow || !follower) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        await User.updateOne(
            { _id: targetId },
            { $pull: { followers: follower._id } }
        );

        await User.updateOne(
            { _id: followerId },
            { $pull: { following: userToUnfollow._id } }
        );

        res.json({
            message: "User unfollowed successfully!"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// ===============================
// CONNECT TO MONGODB AND START SERVER
// ===============================

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(
                `SocialConnect running at http://localhost:${PORT}`
            );
        });
    })
    .catch(error => {
        console.log(
            "MongoDB Connection Error:",
            error.message
        );
    });
