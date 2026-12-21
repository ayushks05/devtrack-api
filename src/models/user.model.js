import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "User is required"],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [3, "User name is must be atleast 3 characters"],
      maxlength: [18, "Username can not exceed 18 characters"],
      match: [
        /^[a-z0-9_]+$/,
        "Username can contain only letters, numbers and underscores",
      ],
    },
    fullName: {
      type: String,
      required: [true, "fullname is required"],
      trim: true,
      maxlength: [18, "Fullname cannot exceed 18 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "password is atleast 8 characters"],
    },
    avatar: {
      type: String,
      default: "",
    },
    refreshToken: {
      type: String,
      select: false,
    },
    isactive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (document, returnedObject) => {
        delete returnedObject.password;
        delete returnedObject.refreshToken;
        return returnedObject;
      },
    },
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.isPasswordCorrect = async function (password) {
  return await bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function () {
  return jwt.sign(
    {
      sub: this._id.toString(),
      email: this.email,
      username: this.username,
      fullname: this.fullname,
      tokenType: "access",
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "15m",
    }
  );
};

userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    {
      sub: this._id.toString(),
      tokenType: "refresh",
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "7d",
    }
  );
};

const User = mongoose.model("User", userSchema);

export default User;
