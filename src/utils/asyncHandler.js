const asyncHandler = (requestHandler) => {
  return (req, res, next) => {
    Promise.resolve()
      .then(() => requestHandler(req, res, next))
      .catch((err) => next(err));
  };
};

export { asyncHandler };
