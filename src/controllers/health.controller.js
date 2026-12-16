const healthcheck = async (_req, res) => {
    return res
        .status(200)
        .json(
            {
                success: true,
                message: "DevTrack api is running",
                data: {
                    service: "DevTrack API",
                    status: "healthy",
                    timestamp: new Date().toISOString(),
                    uptime: process.uptime()
                }
            }
        );
};

export { healthcheck };