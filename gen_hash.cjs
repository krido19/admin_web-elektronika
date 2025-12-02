const bcrypt = require('bcryptjs');
const password = 'password123';
const salt = bcrypt.genSaltSync(10);
const hash = bcrypt.hashSync(password, salt);
const fs = require('fs');
fs.writeFileSync('hash.txt', hash);
console.log('Hash written to hash.txt');
