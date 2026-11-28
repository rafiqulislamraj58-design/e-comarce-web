import { Order } from "../orders/order.model.js";
import { Product } from "../products/product.model.js";
import { User } from "../users/user.model.js";
import { Payment } from "../payments/payment.model.js";
import { Wholesale } from "../wholesale/wholesale.model.js";

export const getDashboardStats = async () => {
  const [
    revenueResult,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
    totalProducts,
    lowStockProducts,
    totalCustomers,
    pendingPayments,
    pendingWholesaleInquiries,
    recentOrders,
  ] = await Promise.all([
    // মোট Paid Revenue (Cancelled অর্ডার বাদে)
    Order.aggregate([
      {
        $match: {
          paymentStatus: "Paid",
          orderStatus: { $ne: "Cancelled" },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
        },
      },
    ]),
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: "Pending" }),
    Order.countDocuments({ orderStatus: "Delivered" }),
    Order.countDocuments({ orderStatus: "Cancelled" }),
    Product.countDocuments(),
    Product.find({ stock: { $lte: 5 }, isActive: true })
      .select("name sku stock price")
      .sort({ stock: 1 })
      .limit(10),
    User.countDocuments({ role: "customer" }),
    Payment.countDocuments({ status: "Pending Verification" }),
    Wholesale.countDocuments({ status: "Pending" }),
    Order.find()
      .select("orderNumber customerName totalAmount orderStatus paymentStatus createdAt")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const totalRevenue = revenueResult[0]?.totalRevenue || 0;

  return {
    overview: {
      totalRevenue,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalProducts,
      totalCustomers,
      pendingPayments,
      pendingWholesaleInquiries,
    },
    lowStockProducts,
    recentOrders,
  };
};