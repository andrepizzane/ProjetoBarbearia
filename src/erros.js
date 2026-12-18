const fail = (msg, code = 400) => { throw Object.assign(new Error(msg), { code, msg }); };
module.exports = { fail };
