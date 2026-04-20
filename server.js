const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();
const app = express();
const { setServers } = require("dns").promises;
setServers(["1.1.1.1", "8.8.8.8"]);
// Middleware
app.use(cors());
app.use(express.json()); // Cho phep server doc JSON tu request body
app.use(morgan('combined')); // Logging HTTP request

// Middleware response chuan hoa
app.use((req, res, next) => {
    const originalJson = res.json;
    res.json = function(data) {
        if (data && typeof data === 'object') {
            // Neu da la response chuan hoa roi thi khong xu ly
            if (data.success !== undefined) {
                return originalJson.call(this, data);
            }
            // Neu la error message
            if (data.message && !data.data) {
                return originalJson.call(this, {
                    success: false,
                    message: data.message
                });
            }
            // Response thanh cong
            const statusCode = res.statusCode;
            const success = statusCode < 400;
            const response = {
                success: success,
                data: data,
                message: success ? 'Success' : 'Error'
            };
            return originalJson.call(this, response);
        }
        return originalJson.call(this, data);
    };
    next();
});
const orderRoutes = require('./routes/orderRoutes');
app.use('/api/orders', orderRoutes);
// Ket noi MongoDB
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected!'))
    .catch(err => console.error('❌ Connection error:', err));
// Route kiem tra server
app.get('/', (req, res) => {
    res.send('API Quan ly Don hang dang hoat dong...');
});
// Khoi chay server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});