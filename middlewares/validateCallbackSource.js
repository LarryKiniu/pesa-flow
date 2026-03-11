const logger = require("../configs/logger");

const MPESA_IP_WHITELIST = process.env.MPESA_IP_WHITELIST ? process.env.MPESA_IP_WHITELIST.split(",").map(ip => ip.trim()) : [];

const validateCallbackSource = ( req, res, next ) => {
	if( MPESA_IP_WHITELIST.length === 0 ){
		return next();
	}

	const clientIp = req.ip || req.connection.remoteAddress;
	const normalizedIp = clientIp.replace(/^::ffff:/,"");

	if( !MPESA_IP_WHITELIST.includes(normalizedIp) ){
		logger.warn(`Callback rejected from unauthorized IP: ${normalizedIp}`);
		return res.status(403).json({ message: "Forbidden"});
	}

	next();
};

module.exports = validateCallbackSource;

