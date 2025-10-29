// 生成bcrypt密码哈希值的临时脚本
import bcrypt from 'bcryptjs';

// 要哈希的密码
const password = 'admin123'; // 替换为您想要的管理员密码

// 使用与项目中相同的salt rounds (10)
const saltRounds = 10;

// 生成哈希值
const hash = bcrypt.hashSync(password, saltRounds);

console.log('生成的bcrypt哈希值:');
console.log(hash);