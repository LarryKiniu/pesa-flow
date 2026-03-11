/**
 * Differentiates between Safaricom and Airtel numbers in Kenya.
 * @param {string} phoneNumber The phone number (e.g., "0722123456" or "+254722123456").
 * @returns {string} The operator name ("Safaricom", "Airtel", or "Other/Unknown").
 */
function getKenyanOperator(phoneNumber) {
    // 1. Sanitize the number (remove country code if present, remove spaces, etc.)
    let cleanNumber = phoneNumber.replace(/\s/g, '').replace(/^\+?254/, '0');

    // Ensure the number starts with '0' and has the correct length for a local number
    if (!cleanNumber.startsWith('0') || cleanNumber.length !== 10) {
        return "Other/Unknown";
    }

    // Extract the prefix (first 4 digits, e.g., "0722")
    const prefix = cleanNumber.substring(0, 4);

    // 2. Define known prefixes
    const safaricomPrefixes = [
        /^070\d$/, 
	/^071\d$/,
	/^072\d$/,
        /^074[0-3]$/, 
	/^0745$/,
	/^0746$/,
	/^0748$/,
        /^075[7-9]$/,
        /^076[8-9]$/,
        /^079\d$/,
        /^011[0-7]$/, // New prefixes
        /^011[2-5]$/  // More new prefixes
    ];

    const airtelPrefixes = [
        /^073\d$/,
        /^075[0-6]$/,
        /^078\d$/,
        /^010[0-8]$/, // New prefixes
        /^0762$/
    ];
    
    // 3. Check the prefix against the lists
    for (const regex of safaricomPrefixes) {
        if (regex.test(prefix)) {
            return "Safaricom";
        }
    }

    for (const regex of airtelPrefixes) {
        if (regex.test(prefix)) {
            return "Airtel";
        }
    }

    // 4. If none of the above, it might be another operator (Telkom, Equitel, Faiba, etc.) or an unknown number
    // Some other operators' prefixes: Telkom (077X), Equitel (0763-0766), Faiba (0747)
    if (/^077\d$/.test(prefix)) return "Telkom";
    if (/^076[3-6]$/.test(prefix)) return "Equitel";
    if (/^0747$/.test(prefix)) return "Faiba 4G";


    return "Other/Unknown";
}

module.exports = getKenyanOperator;
