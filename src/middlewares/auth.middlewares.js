import jwt from 'jsonwebtoken'
import { asyncHandler } from '../utils/asyncHandler.js'
import User from '../models/user.model.js'

const verifyJWT = asyncHandler ( async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res
            .status(401)
            .json({
                success: false,
                message: "Unauthorized: Access token is required"
            })
    }

    const Token = authHeader.split(" ")[1];

    let decodedToken;

    try {
        decodedToken = jwt.verify(
            Token,
            process.env.ACCESS_TOKEN_SECRET
        )
    } catch (error) {
        return res
            .status(401)
            .json({
                success: false,
                message: "Invalid or expired access token"
            })
    }

    if (decodedToken.tokenType !== "access" || !decodedToken.sub) {
        return res
            .status(401)
            .json({
                success: false,
                message: "Invalid access token"
            })
    }

    const user = await User.findById(decodedToken.sub);

    if (!user) {
        return res
            .status(401)
            .json({
                success: false,
                message: "user not found"
            })
    }

    if (!user.isactive) {
        return res
            .status(403)
            .json({
                success: false,
                message: "Your account is inactive"
            })
    }

    req.user = user;

    next()
})

export { verifyJWT };