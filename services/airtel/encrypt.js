const fs = require("fs");
const path = require("path");
const forge = require("node-forge");

const encryptPassword = (AIRTEL_PIN, AIRTEL_PUBLIC_KEY) => {
	let input = AIRTEL_PIN;
	let publicKey = AIRTEL_PUBLIC_KEY;
	return RSA_ECB_PKCS1Padding(input, publicKey);
}

const RSA_ECB_PKCS1Padding = (input, publicKey) => {
	let publicKeyz = forge.pki.publicKeyFromPem(publicKey);
	// convert string to UTF-8 encoded bytes
	let buffer = forge.util.createBuffer(input, "utf8");
	let bytes = buffer.getBytes();
	// encrypt data with a public key using RSAES PKCS#1 v1.5
	let encrypted = publicKeyz.encrypt(bytes, "RSAES-PKCS1-V1_5");
	// base64-encode data to send to the server
	return forge.util.encode64(encrypted);
}

module.exports = encryptPassword;
