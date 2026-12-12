import connectDB from './config/db.js'
import dotenv from 'dotenv'
import express from 'express'

dotenv.config({path: './.env'})

const app = express()

connectDB()
.then(() => {
    app.listen(process.env.PORT || 8000, () => {
        console.log(`server is running on port: ${process.env.PORT}`);
    })
})
.catch((error) => {
    console.log("MongoDB connection failed !!!", error);
})