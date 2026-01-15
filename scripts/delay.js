const ms = parseInt(process.argv[2] || '2000', 10);
setTimeout(() => process.exit(0), ms);
