// 测试数组扩展运算符在有空位的数组上的行为
const arr1 = [1, , 3];
const arr2 = [...arr1];

console.log('Original array:', arr1);
console.log('Spread array:', arr2);
console.log('arr1.length:', arr1.length);
console.log('arr2.length:', arr2.length);
console.log('arr1[1]:', arr1[1]);
console.log('arr2[1]:', arr2[1]);
console.log('arr1.map(x => x + 1):', arr1.map(x => x + 1));
console.log('arr2.map(x => x + 1):', arr2.map(x => x + 1));