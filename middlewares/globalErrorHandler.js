const logger = require("../configs/logger");
const globalErrorHandler = (
	error,
	req,
	res,
	next
) => {
	logger.error(error.stack);

	// check if headers have already been sent
	if(res.headersSent){
		return next(error); // let default express error handler handle it
	}

	const statusCode = error.status || 500;
	const message = error.message || "Internal server error";
	res.status(statusCode).json({
		message: message
	});
};

module.exports = globalErrorHandler;
