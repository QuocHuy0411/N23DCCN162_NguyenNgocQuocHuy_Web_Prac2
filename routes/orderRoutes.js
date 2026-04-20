const express = require('express');
const router = express.Router();
const Order = require('../models/Order');

// Validation function: Kiem tra totalAmount
const validateOrderAmount = (items, totalAmount) => {
    if (!items || items.length === 0) {
        return { valid: false, message: 'Items khong duoc trong' };
    }
    
    const calculatedTotal = items.reduce((sum, item) => {
        return sum + (item.quantity * item.unitPrice);
    }, 0);
    
    // Cho phep sai so nho do lam tron
    if (Math.abs(calculatedTotal - totalAmount) > 0.01) {
        return {
            valid: false,
            message: `totalAmount sai! Yeu cau: ${totalAmount}, Tinh toan: ${calculatedTotal}`
        };
    }
    
    return { valid: true };
};

// 1. Lay toan bo don hang + Loc theo status + Sap xep theo totalAmount
// GET /api/orders
// GET /api/orders?status=pending
// GET /api/orders?sort=asc (hoac desc)
router.get('/', async (req, res) => {
    try {
        let query = {};
        
        // Loc theo status neu co
        if (req.query.status) {
            const validStatus = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
            if (!validStatus.includes(req.query.status)) {
                return res.status(400).json({ 
                    success: false,
                    message: `Status khong hop le. Phai la: ${validStatus.join(', ')}`
                });
            }
            query.status = req.query.status;
        }
        
        let orderQuery = Order.find(query);
        
        // Sap xep theo totalAmount neu co
        if (req.query.sort) {
            if (req.query.sort === 'asc') {
                orderQuery = orderQuery.sort({ totalAmount: 1 });
            } else if (req.query.sort === 'desc') {
                orderQuery = orderQuery.sort({ totalAmount: -1 });
            } else {
                return res.status(400).json({
                    success: false,
                    message: 'sort phai la "asc" hoac "desc"'
                });
            }
        } else {
            orderQuery = orderQuery.sort({ createdAt: -1 });
        }
        
        const orders = await orderQuery;
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. Tim kiem theo ten khach hang
// GET /api/orders/search?name=...
router.get('/search', async (req, res) => {
    try {
        if (!req.query.name) {
            return res.status(400).json({
                success: false,
                message: 'Vui long cung cap parameter "name"'
            });
        }
        
        const orders = await Order.find({
            customerName: { $regex: req.query.name, $options: 'i' }
        }).sort({ createdAt: -1 });
        
        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: `Khong tim thay don hang cua khach hang co ten "${req.query.name}"`
            });
        }
        
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
// 3. Lay don hang theo ID (GET /api/orders/:id)
router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Khong tim thay don hang' });
        res.json(order);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 4. Tao don hang moi (POST /api/orders)
router.post('/', async (req, res) => {
    // Validation totalAmount
    const validation = validateOrderAmount(req.body.items, req.body.totalAmount);
    if (!validation.valid) {
        return res.status(400).json({
            success: false,
            message: validation.message
        });
    }

    const order = new Order({
        customerName: req.body.customerName,
        customerEmail: req.body.customerEmail,
        items: req.body.items,
        totalAmount: req.body.totalAmount,
        status: req.body.status || 'pending'
    });
    
    try {
        const newOrder = await order.save();
        res.status(201).json(newOrder);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 5. Cap nhat trang thai don hang (PUT /api/orders/:id)
router.put('/:id', async (req, res) => {
    // Neu co thay doi items hoac totalAmount thi kiem tra lai
    if (req.body.items || req.body.totalAmount) {
        const order = await Order.findById(req.params.id);
        const items = req.body.items || order.items;
        const totalAmount = req.body.totalAmount || order.totalAmount;
        
        const validation = validateOrderAmount(items, totalAmount);
        if (!validation.valid) {
            return res.status(400).json({
                success: false,
                message: validation.message
            });
        }
    }
    
    try {
        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!updatedOrder) return res.status(404).json({ message: 'Khong tim thay don hang' });
        res.json(updatedOrder);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 6. Xoa don hang (DELETE /api/orders/:id)
router.delete('/:id', async (req, res) => {
    try {
        const deleted = await Order.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ message: 'Khong tim thay don hang' });
        res.json({ message: 'Da xoa don hang thanh cong!' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;