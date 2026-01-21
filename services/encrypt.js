const fs = require("fs");
const path = require("path");
const forge = require("node-forge");

const encryptPassword = (MPESA_PWD, CERT_PATH) => {
	let input = MPESA_PWD;
	const publicCert = fs.readFileSync(path.resolve(process.cwd(), CERT_PATH));
	const cert = forge.pki.certificateFromPem(publicCert);
	let publicKey = forge.pki.publicKeyToPem(cert.publicKey);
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
