const errorHandler = (err, req, res, next) => {
    console.log("ERROR MIDDLEWARE CALLED");
    console.log("Response status type:", typeof res.status);

    const statusCode = err.statusCode || 500;

    return res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        ...(process.env.NODE_ENV === "development" && {
            stack: err.stack,
        }),
    });
};

export { errorHandler };