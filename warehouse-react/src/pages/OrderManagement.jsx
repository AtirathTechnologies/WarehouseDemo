// pages/OrderManagement.jsx
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiPlus,
  FiSearch,
  FiFilter,
  FiDownload,
  FiEye,
  FiEdit,
  FiTrash2,
  FiClipboard,
  FiPackage,
  FiUser,
  FiCalendar,
  FiDollarSign,
  FiShoppingCart,
  FiTruck,
  FiCheckCircle,
  FiXCircle,
  FiRefreshCw,
  FiPrinter,
  FiMapPin,
  FiChevronRight,
  FiChevronDown,
  FiTrendingUp,
  FiBarChart2,
  FiAlertCircle,
  FiMoreVertical,
  FiGrid,
  FiList,
  FiArchive,
  FiSend,
  FiClock,
  FiBox,
  FiShield,
  FiActivity,
  FiPercent,
  FiTarget,
  FiLayers,
  FiBell,
  FiSettings,
  FiCornerUpRight,
  FiPieChart,
  FiSliders,
  FiToggleRight,
  FiAlertTriangle,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";

// Custom Components
const GlassCard = ({ children, className = "" }) => (
  <div className={`glass-card ${className}`}>
    {children}
  </div>
);

const GradientBadge = ({ children, gradient = "from-blue-500 to-purple-500" }) => (
  <span className={`gradient-badge bg-gradient-to-r ${gradient}`}>
    {children}
  </span>
);

const LoadingSkeleton = () => (
  <div className="space-y-4">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="h-20 bg-gradient-to-r from-gray-100 to-gray-200 animate-pulse rounded-xl" />
    ))}
  </div>
);

const StatusPill = ({ status, withIcon = true }) => {
  const configs = {
    pending: {
      gradient: "from-amber-400 to-orange-500",
      bg: "bg-gradient-to-r from-amber-50 to-orange-50",
      border: "border-amber-200",
      icon: "⏳",
    },
    processing: {
      gradient: "from-blue-500 to-cyan-500",
      bg: "bg-gradient-to-r from-blue-50 to-cyan-50",
      border: "border-blue-200",
      icon: "⚙️",
    },
    packed: {
      gradient: "from-purple-500 to-pink-500",
      bg: "bg-gradient-to-r from-purple-50 to-pink-50",
      border: "border-purple-200",
      icon: "📦",
    },
    shipped: {
      gradient: "from-indigo-500 to-blue-500",
      bg: "bg-gradient-to-r from-indigo-50 to-blue-50",
      border: "border-indigo-200",
      icon: "🚚",
    },
    delivered: {
      gradient: "from-emerald-500 to-green-500",
      bg: "bg-gradient-to-r from-emerald-50 to-green-50",
      border: "border-emerald-200",
      icon: "✓",
    },
    cancelled: {
      gradient: "from-rose-500 to-red-500",
      bg: "bg-gradient-to-r from-rose-50 to-red-50",
      border: "border-rose-200",
      icon: "✗",
    },
    returned: {
      gradient: "from-orange-500 to-amber-500",
      bg: "bg-gradient-to-r from-orange-50 to-amber-50",
      border: "border-orange-200",
      icon: "↩️",
    },
  };

  const config = configs[status] || configs.pending;

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bg} border ${config.border} backdrop-blur-sm`}>
      {withIcon && <span className="text-sm">{config.icon}</span>}
      <span className={`text-xs font-semibold bg-gradient-to-r ${config.gradient} bg-clip-text text-transparent`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    </div>
  );
};

const AnimatedCounter = ({ value, prefix = "", suffix = "" }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isVisible) {
      let start = 0;
      const duration = 2000;
      const increment = value / (duration / 16);

      const timer = setInterval(() => {
        start += increment;
        if (start >= value) {
          setDisplayValue(value);
          clearInterval(timer);
        } else {
          setDisplayValue(Math.floor(start));
        }
      }, 16);

      return () => clearInterval(timer);
    }
  }, [isVisible, value]);

  return (
    <span ref={ref} className="font-bold">
      {prefix}{typeof value === 'number' ? displayValue.toLocaleString() : value}{suffix}
    </span>
  );
};

export default function OrderManagement() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [warehouseFilter, setWarehouseFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [viewMode, setViewMode] = useState("table"); // 'table' or 'grid'
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [analytics, setAnalytics] = useState({
    revenueGrowth: 24.5,
    avgOrderValue: 1250,
    conversionRate: 3.2,
    customerSatisfaction: 4.8,
  });

  const orderStatuses = {
    pending: { label: "Pending", color: "from-amber-400 to-orange-500", icon: "⏳" },
    processing: { label: "Processing", color: "from-blue-500 to-cyan-500", icon: "⚙️" },
    packed: { label: "Packed", color: "from-purple-500 to-pink-500", icon: "📦" },
    shipped: { label: "Shipped", color: "from-indigo-500 to-blue-500", icon: "🚚" },
    delivered: { label: "Delivered", color: "from-emerald-500 to-green-500", icon: "✓" },
    cancelled: { label: "Cancelled", color: "from-rose-500 to-red-500", icon: "✗" },
    returned: { label: "Returned", color: "from-orange-500 to-amber-500", icon: "↩️" },
  };

  const warehouses = [
    { id: "main", name: "Main Warehouse", location: "New York", capacity: "85%", efficiency: "94%" },
    { id: "west", name: "West Warehouse", location: "Los Angeles", capacity: "72%", efficiency: "89%" },
    { id: "east", name: "East Warehouse", location: "Miami", capacity: "68%", efficiency: "92%" },
    { id: "north", name: "North Warehouse", location: "Chicago", capacity: "91%", efficiency: "87%" },
    { id: "south", name: "South Warehouse", location: "Dallas", capacity: "79%", efficiency: "95%" },
  ];

  const mockOrders = [
    {
      id: "ORD-2024-001",
      customer: {
        name: "John Smith",
        email: "john@example.com",
        phone: "+1 234 567 8900",
        address: "123 Main St, New York, NY 10001",
        customerId: "CUST-001",
        loyaltyTier: "Platinum",
        lifetimeValue: 12500,
      },
      date: "2024-01-15",
      total: 1250.75,
      status: "delivered",
      items: [
        { id: "ITEM-001", name: "Wireless Headphones", quantity: 2, price: 299.99, sku: "WH-2024-BLK", category: "Electronics" },
        { id: "ITEM-002", name: "Smart Watch", quantity: 1, price: 450.50, sku: "SW-2024-SLV", category: "Wearables" },
        { id: "ITEM-003", name: "USB-C Cable", quantity: 3, price: 16.99, sku: "CABLE-USB-C", category: "Accessories" },
      ],
      warehouse: "main",
      shipping: {
        method: "Express",
        trackingNumber: "TRK-789012345",
        carrier: "FedEx",
        estimatedDelivery: "2024-01-18",
        actualDelivery: "2024-01-17",
        cost: 24.99,
      },
      payment: {
        method: "Credit Card",
        status: "paid",
        transactionId: "TXN-789012",
        amount: 1250.75,
        currency: "USD",
      },
      notes: "Customer requested gift wrapping",
      priority: "normal",
      riskLevel: "low",
    },
    {
      id: "ORD-2024-002",
      customer: {
        name: "Emma Johnson",
        email: "emma@example.com",
        phone: "+1 234 567 8901",
        address: "456 Oak Ave, Los Angeles, CA 90001",
        customerId: "CUST-002",
        loyaltyTier: "Gold",
        lifetimeValue: 8500,
      },
      date: "2024-01-14",
      total: 890.5,
      status: "shipped",
      items: [
        { id: "ITEM-004", name: "Laptop", quantity: 1, price: 799.99, sku: "LP-2024-PRO", category: "Electronics" },
        { id: "ITEM-005", name: "Laptop Sleeve", quantity: 1, price: 45.50, sku: "SLEEVE-15", category: "Accessories" },
        { id: "ITEM-006", name: "Wireless Mouse", quantity: 2, price: 29.99, sku: "MOUSE-WL", category: "Accessories" },
      ],
      warehouse: "west",
      shipping: {
        method: "Standard",
        trackingNumber: "TRK-789012346",
        carrier: "UPS",
        estimatedDelivery: "2024-01-20",
        actualDelivery: null,
        cost: 12.99,
      },
      payment: {
        method: "PayPal",
        status: "paid",
        transactionId: "TXN-789013",
        amount: 890.5,
        currency: "USD",
      },
      notes: "",
      priority: "normal",
      riskLevel: "low",
    },
    {
      id: "ORD-2024-003",
      customer: {
        name: "Robert Brown",
        email: "robert@example.com",
        phone: "+1 234 567 8902",
        address: "789 Pine Rd, Chicago, IL 60601",
        customerId: "CUST-003",
        loyaltyTier: "Diamond",
        lifetimeValue: 24500,
      },
      date: "2024-01-14",
      total: 2450.0,
      status: "processing",
      items: [
        { id: "ITEM-007", name: "Gaming Console", quantity: 1, price: 499.99, sku: "GC-2024", category: "Gaming" },
        { id: "ITEM-008", name: "4K Monitor", quantity: 2, price: 349.99, sku: "MON-4K-27", category: "Electronics" },
        { id: "ITEM-009", name: "Gaming Chair", quantity: 1, price: 299.99, sku: "CHAIR-GM", category: "Furniture" },
        { id: "ITEM-010", name: "Controller", quantity: 2, price: 59.99, sku: "CTRL-WL", category: "Gaming" },
        { id: "ITEM-011", name: "Headset", quantity: 1, price: 129.99, sku: "HS-GM", category: "Audio" },
      ],
      warehouse: "main",
      shipping: {
        method: "Express",
        trackingNumber: null,
        carrier: "FedEx",
        estimatedDelivery: "2024-01-19",
        actualDelivery: null,
        cost: 34.99,
      },
      payment: {
        method: "Credit Card",
        status: "paid",
        transactionId: "TXN-789014",
        amount: 2450.0,
        currency: "USD",
      },
      notes: "High priority customer - VIP",
      priority: "high",
      riskLevel: "medium",
    },
    {
      id: "ORD-2024-004",
      customer: {
        name: "Sarah Wilson",
        email: "sarah@example.com",
        phone: "+1 234 567 8903",
        address: "321 Elm St, Miami, FL 33101",
        customerId: "CUST-004",
        loyaltyTier: "Silver",
        lifetimeValue: 3200,
      },
      date: "2024-01-13",
      total: 560.25,
      status: "pending",
      items: [
        { id: "ITEM-012", name: "Smartphone", quantity: 1, price: 549.99, sku: "PHN-SMART-2024", category: "Electronics" },
        { id: "ITEM-013", name: "Screen Protector", quantity: 2, price: 9.99, sku: "PROT-GLASS", category: "Accessories" },
        { id: "ITEM-014", name: "Phone Case", quantity: 1, price: 19.99, sku: "CASE-TPU", category: "Accessories" },
      ],
      warehouse: "east",
      shipping: {
        method: "Standard",
        trackingNumber: null,
        carrier: "USPS",
        estimatedDelivery: "2024-01-22",
        actualDelivery: null,
        cost: 8.99,
      },
      payment: {
        method: "Credit Card",
        status: "pending",
        transactionId: null,
        amount: 560.25,
        currency: "USD",
      },
      notes: "Waiting for payment confirmation",
      priority: "normal",
      riskLevel: "high",
    },
    {
      id: "ORD-2024-005",
      customer: {
        name: "Michael Davis",
        email: "michael@example.com",
        phone: "+1 234 567 8904",
        address: "654 Maple Dr, Dallas, TX 75201",
        customerId: "CUST-005",
        loyaltyTier: "Bronze",
        lifetimeValue: 1800,
      },
      date: "2024-01-12",
      total: 1780.0,
      status: "cancelled",
      items: [
        { id: "ITEM-015", name: "Tablet", quantity: 1, price: 449.99, sku: "TAB-2024", category: "Electronics" },
        { id: "ITEM-016", name: "Keyboard", quantity: 1, price: 129.99, sku: "KB-WL", category: "Accessories" },
        { id: "ITEM-017", name: "Tablet Stand", quantity: 1, price: 39.99, sku: "STAND-TAB", category: "Accessories" },
        { id: "ITEM-018", name: "Stylus Pen", quantity: 2, price: 49.99, sku: "PEN-STYLUS", category: "Accessories" },
      ],
      warehouse: "main",
      shipping: {
        method: "Express",
        trackingNumber: null,
        carrier: null,
        estimatedDelivery: null,
        actualDelivery: null,
        cost: 0,
      },
      payment: {
        method: "Credit Card",
        status: "refunded",
        transactionId: "TXN-789015",
        amount: 1780.0,
        currency: "USD",
      },
      notes: "Customer cancelled order before shipping",
      priority: "normal",
      riskLevel: "low",
    },
    {
      id: "ORD-2024-006",
      customer: {
        name: "Lisa Anderson",
        email: "lisa@example.com",
        phone: "+1 234 567 8905",
        address: "987 Cedar Ln, Seattle, WA 98101",
        customerId: "CUST-006",
        loyaltyTier: "Gold",
        lifetimeValue: 9200,
      },
      date: "2024-01-11",
      total: 329.99,
      status: "packed",
      items: [
        { id: "ITEM-019", name: "Bluetooth Speaker", quantity: 1, price: 129.99, sku: "SPK-BT", category: "Audio" },
        { id: "ITEM-020", name: "Portable Charger", quantity: 2, price: 79.99, sku: "PWR-BANK", category: "Electronics" },
        { id: "ITEM-021", name: "Cables Bundle", quantity: 1, price: 39.99, sku: "CABLE-BUNDLE", category: "Accessories" },
      ],
      warehouse: "west",
      shipping: {
        method: "Standard",
        trackingNumber: "TRK-789012347",
        carrier: "UPS",
        estimatedDelivery: "2024-01-18",
        actualDelivery: null,
        cost: 9.99,
      },
      payment: {
        method: "Apple Pay",
        status: "paid",
        transactionId: "TXN-789016",
        amount: 329.99,
        currency: "USD",
      },
      notes: "Ready for pickup by carrier",
      priority: "normal",
      riskLevel: "low",
    },
    {
      id: "ORD-2024-007",
      customer: {
        name: "David Miller",
        email: "david@example.com",
        phone: "+1 234 567 8906",
        address: "147 Birch Blvd, Boston, MA 02101",
        customerId: "CUST-007",
        loyaltyTier: "Diamond",
        lifetimeValue: 31200,
      },
      date: "2024-01-10",
      total: 2199.99,
      status: "delivered",
      items: [
        { id: "ITEM-022", name: "Gaming Laptop", quantity: 1, price: 1899.99, sku: "LP-GM-PRO", category: "Electronics" },
        { id: "ITEM-023", name: "Cooling Pad", quantity: 1, price: 49.99, sku: "COOL-PAD", category: "Accessories" },
        { id: "ITEM-024", name: "Gaming Mousepad", quantity: 1, price: 34.99, sku: "PAD-GM-XL", category: "Gaming" },
        { id: "ITEM-025", name: "Keyboard Wrist Rest", quantity: 1, price: 24.99, sku: "REST-WRIST", category: "Accessories" },
        { id: "ITEM-026", name: "HDMI Cable", quantity: 2, price: 19.99, sku: "CABLE-HDMI", category: "Accessories" },
      ],
      warehouse: "north",
      shipping: {
        method: "Overnight",
        trackingNumber: "TRK-789012348",
        carrier: "DHL",
        estimatedDelivery: "2024-01-11",
        actualDelivery: "2024-01-11",
        cost: 49.99,
      },
      payment: {
        method: "Credit Card",
        status: "paid",
        transactionId: "TXN-789017",
        amount: 2199.99,
        currency: "USD",
      },
      notes: "Customer satisfied with delivery - Left 5-star review",
      priority: "high",
      riskLevel: "low",
    },
    {
      id: "ORD-2024-008",
      customer: {
        name: "Jennifer Taylor",
        email: "jennifer@example.com",
        phone: "+1 234 567 8907",
        address: "258 Spruce Ct, Phoenix, AZ 85001",
        customerId: "CUST-008",
        loyaltyTier: "Silver",
        lifetimeValue: 4100,
      },
      date: "2024-01-09",
      total: 745.50,
      status: "returned",
      items: [
        { id: "ITEM-027", name: "Smart Thermostat", quantity: 1, price: 249.99, sku: "THERMO-SMART", category: "Smart Home" },
        { id: "ITEM-028", name: "Smart Light Bulbs", quantity: 4, price: 99.99, sku: "BULB-SMART", category: "Smart Home" },
        { id: "ITEM-029", name: "Smart Plug", quantity: 2, price: 49.99, sku: "PLUG-SMART", category: "Smart Home" },
        { id: "ITEM-030", name: "Installation Kit", quantity: 1, price: 29.99, sku: "KIT-INSTALL", category: "Accessories" },
      ],
      warehouse: "south",
      shipping: {
        method: "Standard",
        trackingNumber: "TRK-789012349",
        carrier: "USPS",
        estimatedDelivery: "2024-01-12",
        actualDelivery: "2024-01-12",
        cost: 12.99,
      },
      payment: {
        method: "PayPal",
        status: "refunded",
        transactionId: "TXN-789018",
        amount: 745.50,
        currency: "USD",
      },
      notes: "Return initiated due to compatibility issues",
      priority: "normal",
      riskLevel: "medium",
    },
  ];

  useEffect(() => {
    setTimeout(() => {
      setOrders(mockOrders);
      setLoading(false);
    }, 1200);
  }, []);

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer.phone.includes(searchTerm) ||
      (order.shipping.trackingNumber && 
        order.shipping.trackingNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    const matchesWarehouse =
      warehouseFilter === "all" || order.warehouse === warehouseFilter;

    const orderDate = new Date(order.date);
    const today = new Date();
    const last7Days = new Date(today.setDate(today.getDate() - 7));
    const last30Days = new Date(today.setDate(today.getDate() - 30));
    
    let matchesDate = true;
    if (dateFilter === "today") {
      matchesDate = orderDate.toDateString() === new Date().toDateString();
    } else if (dateFilter === "last7") {
      matchesDate = orderDate >= last7Days;
    } else if (dateFilter === "last30") {
      matchesDate = orderDate >= last30Days;
    }

    return matchesSearch && matchesStatus && matchesWarehouse && matchesDate;
  });

  const stats = {
    total: orders.length,
    totalAmount: orders.reduce((sum, order) => sum + order.total, 0),
    avgOrderValue: orders.length > 0 ? orders.reduce((sum, order) => sum + order.total, 0) / orders.length : 0,
    pending: orders.filter((order) => order.status === "pending").length,
    processing: orders.filter((order) => order.status === "processing").length,
    packed: orders.filter((order) => order.status === "packed").length,
    shipped: orders.filter((order) => order.status === "shipped").length,
    delivered: orders.filter((order) => order.status === "delivered").length,
    cancelled: orders.filter((order) => order.status === "cancelled").length,
    returned: orders.filter((order) => order.status === "returned").length,
  };

  const handleViewOrder = (orderId) => navigate(`/orders/${orderId}`);
  const handleEditOrder = (orderId) => navigate(`/orders/edit/${orderId}`);
  const handleCreateOrder = () => navigate("/orders/create");

  const handleDeleteOrder = (orderId) => {
    if (window.confirm("Are you sure you want to delete this order?")) {
      setOrders(orders.filter((order) => order.id !== orderId));
      setSelectedOrders(selectedOrders.filter(id => id !== orderId));
    }
  };

  const handleExportOrders = () => {
    const csvContent = [
      ['Order ID', 'Customer', 'Date', 'Total', 'Status', 'Items', 'Warehouse', 'Payment Status', 'Tracking Number'],
      ...filteredOrders.map(order => [
        order.id,
        order.customer.name,
        order.date,
        `$${order.total.toFixed(2)}`,
        orderStatuses[order.status].label,
        order.items.reduce((sum, item) => sum + item.quantity, 0),
        warehouses.find(w => w.id === order.warehouse)?.name || order.warehouse,
        order.payment.status,
        order.shipping.trackingNumber || 'N/A'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleBulkStatusUpdate = (newStatus) => {
    if (selectedOrders.length === 0) {
      alert("Please select orders to update");
      return;
    }

    if (window.confirm(`Update ${selectedOrders.length} order(s) to ${orderStatuses[newStatus].label}?`)) {
      const updatedOrders = orders.map(order => 
        selectedOrders.includes(order.id) 
          ? { ...order, status: newStatus }
          : order
      );
      setOrders(updatedOrders);
      setSelectedOrders([]);
    }
  };

  const handleSelectAll = () => {
    if (selectedOrders.length === filteredOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(filteredOrders.map(order => order.id));
    }
  };

  const handleSelectOrder = (orderId) => {
    if (selectedOrders.includes(orderId)) {
      setSelectedOrders(selectedOrders.filter(id => id !== orderId));
    } else {
      setSelectedOrders([...selectedOrders, orderId]);
    }
  };

  const toggleExpandOrder = (orderId) => {
    setExpandedOrder(expandedOrder === orderId ? null : orderId);
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      high: "bg-gradient-to-r from-rose-500 to-pink-500",
      normal: "bg-gradient-to-r from-blue-500 to-cyan-500",
      low: "bg-gradient-to-r from-emerald-500 to-green-500",
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold text-white ${colors[priority]}`}>
        {priority.toUpperCase()}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <LoadingSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6">
      {/* Custom CSS for glass effects and gradients */}
      <style jsx>{`
        .glass-card {
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow: 0 8px 32px rgba(31, 38, 135, 0.07);
        }
        
        .gradient-badge {
          @apply px-3 py-1 rounded-full text-xs font-semibold text-white shadow-sm;
        }
        
        .hover-lift {
          transition: all 0.3s ease;
        }
        
        .hover-lift:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 40px rgba(31, 38, 135, 0.12);
        }
        
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
        
        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
          margin-right: 6px;
        }
        
        .fade-in {
          animation: fadeIn 0.5s ease-in;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with Gradient */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-2xl p-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg">
                  <FiClipboard className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    Order Management
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Real-time order tracking and management dashboard
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 pt-2">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FiActivity className="w-4 h-4 text-emerald-500" />
                  <span className="font-medium">Live Updates</span>
                </div>
                <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FiShield className="w-4 h-4 text-blue-500" />
                  <span className="font-medium">Secure Processing</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setViewMode(viewMode === 'table' ? 'grid' : 'table')}
                className="flex items-center gap-2 px-4 py-2.5 glass-card rounded-xl hover-lift hover:shadow-lg transition-all"
              >
                {viewMode === 'table' ? <FiGrid className="w-4 h-4" /> : <FiList className="w-4 h-4" />}
                <span className="font-medium">{viewMode === 'table' ? 'Grid View' : 'Table View'}</span>
              </button>
              <button
                onClick={handleExportOrders}
                className="flex items-center gap-2 px-4 py-2.5 glass-card rounded-xl hover-lift hover:shadow-lg transition-all"
              >
                <FiDownload className="w-4 h-4" />
                <span className="font-medium">Export</span>
              </button>
              <button
                onClick={handleCreateOrder}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover-lift hover:shadow-lg transition-all shadow-md"
              >
                <FiPlus className="w-5 h-5" />
                <span className="font-semibold">Create Order</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Advanced Stats Dashboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="glass-card rounded-2xl p-5 hover-lift group">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 group-hover:scale-110 transition-transform">
                <FiDollarSign className="w-6 h-6 text-blue-600" />
              </div>
              <FiTrendingUp className="w-5 h-5 text-emerald-500" />
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Total Revenue</h3>
            <div className="text-2xl font-bold text-gray-900 mb-2">
              $<AnimatedCounter value={Math.round(stats.totalAmount)} />
            </div>
            <div className="flex items-center text-sm">
              <span className="text-emerald-600 font-medium">+{analytics.revenueGrowth}%</span>
              <span className="text-gray-500 ml-2">from last month</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 hover-lift group">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 group-hover:scale-110 transition-transform">
                <FiShoppingCart className="w-6 h-6 text-purple-600" />
              </div>
              <FiBarChart2 className="w-5 h-5 text-blue-500" />
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Total Orders</h3>
            <div className="text-2xl font-bold text-gray-900 mb-2">
              <AnimatedCounter value={stats.total} />
            </div>
            <div className="flex items-center text-sm">
              <span className="text-emerald-600 font-medium">+12.4%</span>
              <span className="text-gray-500 ml-2">growth rate</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 hover-lift group">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-50 to-green-50 group-hover:scale-110 transition-transform">
                <FiTarget className="w-6 h-6 text-emerald-600" />
              </div>
              <FiPercent className="w-5 h-5 text-purple-500" />
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Avg Order Value</h3>
            <div className="text-2xl font-bold text-gray-900 mb-2">
              $<AnimatedCounter value={Math.round(stats.avgOrderValue)} />
            </div>
            <div className="flex items-center text-sm">
              <span className="text-emerald-600 font-medium">+8.2%</span>
              <span className="text-gray-500 ml-2">from last quarter</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 hover-lift group">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 group-hover:scale-110 transition-transform">
                <FiPackage className="w-6 h-6 text-amber-600" />
              </div>
              <FiAlertCircle className="w-5 h-5 text-amber-500" />
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">Pending Orders</h3>
            <div className="text-2xl font-bold text-gray-900 mb-2">
              <AnimatedCounter value={stats.pending} />
            </div>
            <div className="text-sm text-gray-500">
              Requires immediate attention
            </div>
          </div>
        </motion.div>

        {/* Status Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Order Status Distribution</h2>
            <button className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1">
              View Details <FiChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {Object.entries(orderStatuses).map(([key, { label, color }]) => {
              const count = stats[key];
              const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
              
              return (
                <div key={key} className="text-center group cursor-pointer">
                  <div className="relative inline-flex items-center justify-center w-16 h-16 mb-2">
                    <svg className="w-full h-full" viewBox="0 0 36 36">
                      <path
                        d="M18 2.0845
                          a 15.9155 15.9155 0 0 1 0 31.831
                          a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="url(#gradient)"
                        strokeWidth="3"
                        strokeDasharray={`${percentage}, 100`}
                      />
                      <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="currentColor" className={`text-gradient ${color.split(' ')[1]}`} />
                          <stop offset="100%" stopColor="currentColor" className={`text-gradient ${color.split(' ')[3]}`} />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="absolute text-lg font-bold">{count}</span>
                  </div>
                  <div className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors">
                    {label}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{percentage.toFixed(1)}%</div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Bulk Actions Bar */}
        {selectedOrders.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card rounded-2xl p-4 border-l-4 border-indigo-500 shadow-lg"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-100">
                  <FiSend className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {selectedOrders.length} order(s) selected
                  </h3>
                  <p className="text-sm text-gray-600">Perform bulk actions</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  onChange={(e) => handleBulkStatusUpdate(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Update Status</option>
                  {Object.entries(orderStatuses).map(([key, { label }]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
                <button className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all">
                  <FiPrinter className="w-4 h-4 inline mr-2" />
                  Print Labels
                </button>
                <button
                  onClick={() => setSelectedOrders([])}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Advanced Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <FiSliders className="w-5 h-5 text-indigo-600" />
              Advanced Filters
            </h2>
            <button className="text-sm text-gray-600 hover:text-gray-900">
              Reset Filters
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative group">
              <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-indigo-600 transition-colors" />
              <input
                type="text"
                placeholder="Search orders..."
                className="w-full pl-12 pr-4 py-3.5 glass-card rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="relative group">
              <FiFilter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-indigo-600 transition-colors" />
              <select
                className="w-full pl-12 pr-4 py-3.5 glass-card rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent appearance-none transition-all"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                {Object.entries(orderStatuses).map(([key, { label }]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <FiChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            </div>
            
            <div className="relative group">
              <FiMapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-indigo-600 transition-colors" />
              <select
                className="w-full pl-12 pr-4 py-3.5 glass-card rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent appearance-none transition-all"
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
              >
                <option value="all">All Warehouses</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
              <FiChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            </div>
            
            <div className="relative group">
              <FiCalendar className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-indigo-600 transition-colors" />
              <select
                className="w-full pl-12 pr-4 py-3.5 glass-card rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent appearance-none transition-all"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="last7">Last 7 Days</option>
                <option value="last30">Last 30 Days</option>
                <option value="custom">Custom Range</option>
              </select>
              <FiChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            </div>
          </div>
          
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="px-4 py-2 bg-gradient-to-r from-indigo-50 to-blue-50 text-indigo-700 rounded-lg text-sm font-medium">
              High Priority
            </button>
            <button className="px-4 py-2 bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 rounded-lg text-sm font-medium">
              Paid Orders
            </button>
            <button className="px-4 py-2 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 rounded-lg text-sm font-medium">
              Needs Attention
            </button>
            <button className="px-4 py-2 bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 rounded-lg text-sm font-medium">
              Large Orders
            </button>
          </div>
        </motion.div>

        {/* Orders Table/Grid View */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card rounded-2xl overflow-hidden"
        >
          {/* Table Header */}
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <input
                  type="checkbox"
                  checked={filteredOrders.length > 0 && selectedOrders.length === filteredOrders.length}
                  onChange={handleSelectAll}
                  className="w-5 h-5 rounded-lg border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-medium text-gray-700">
                  {filteredOrders.length} orders found
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-sm text-gray-600">
                  Sort by:
                  <select className="ml-2 border-0 bg-transparent focus:ring-0">
                    <option>Date (Newest)</option>
                    <option>Total (Highest)</option>
                    <option>Status</option>
                  </select>
                </div>
                <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                  <FiSettings className="w-4 h-4 text-gray-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Orders List */}
          <div className="divide-y divide-gray-200">
            {filteredOrders.map((order, index) => {
              const warehouse = warehouses.find(w => w.id === order.warehouse);
              
              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className={`px-6 py-4 hover:bg-gradient-to-r hover:from-gray-50/50 hover:to-gray-100/50 transition-all ${selectedOrders.includes(order.id) ? 'bg-gradient-to-r from-indigo-50/50 to-blue-50/50' : ''}`}
                >
                  <div className="flex items-start gap-4">
                    <input
                      type="checkbox"
                      checked={selectedOrders.includes(order.id)}
                      onChange={() => handleSelectOrder(order.id)}
                      className="w-5 h-5 mt-5 rounded-lg border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                              <FiShoppingCart className="w-5 h-5 text-indigo-600" />
                              {order.id}
                            </h3>
                            {getPriorityBadge(order.priority)}
                            <StatusPill status={order.status} />
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <FiUser className="w-4 h-4" />
                              {order.customer.name}
                            </span>
                            <span className="flex items-center gap-1">
                              <FiCalendar className="w-4 h-4" />
                              {new Date(order.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                            <span className="flex items-center gap-1">
                              <FiLayers className="w-4 h-4" />
                              {order.items.length} items
                            </span>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                            ${order.total.toFixed(2)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {order.payment.method}
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <FiPackage className="w-4 h-4 text-gray-400" />
                            <span className="font-medium">Warehouse:</span>
                            <span>{warehouse?.name}</span>
                          </div>
                          {order.shipping.trackingNumber && (
                            <div className="flex items-center gap-2 text-sm">
                              <FiTruck className="w-4 h-4 text-gray-400" />
                              <span className="font-medium">Tracking:</span>
                              <span className="font-mono text-indigo-600">{order.shipping.trackingNumber}</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <FiBox className="w-4 h-4 text-gray-400" />
                            <span className="font-medium">Items:</span>
                            <span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} units</span>
                          </div>
                          <div className="text-sm text-gray-600">
                            {order.items.slice(0, 2).map(item => item.name).join(', ')}
                            {order.items.length > 2 && ` +${order.items.length - 2} more`}
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="text-sm">
                            <span className="font-medium">Customer Tier: </span>
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              order.customer.loyaltyTier === 'Diamond' ? 'bg-gradient-to-r from-cyan-50 to-blue-50 text-cyan-700' :
                              order.customer.loyaltyTier === 'Platinum' ? 'bg-gradient-to-r from-gray-50 to-slate-50 text-gray-700' :
                              order.customer.loyaltyTier === 'Gold' ? 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700' :
                              'bg-gradient-to-r from-stone-50 to-neutral-50 text-stone-700'
                            }`}>
                              {order.customer.loyaltyTier}
                            </span>
                          </div>
                          {order.notes && (
                            <div className="text-sm text-gray-600 italic">
                              "{order.notes}"
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleExpandOrder(order.id)}
                            className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
                          >
                            {expandedOrder === order.id ? (
                              <>
                                <FiChevronDown className="w-4 h-4" />
                                Hide Details
                              </>
                            ) : (
                              <>
                                <FiChevronRight className="w-4 h-4" />
                                Show Details
                              </>
                            )}
                          </button>
                          <span className="text-xs text-gray-400 mx-2">•</span>
                          <div className="text-xs px-2 py-1 rounded-full bg-gradient-to-r from-gray-100 to-gray-200">
                            {order.riskLevel.toUpperCase()} RISK
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleViewOrder(order.id)}
                            className="p-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                            title="View Details"
                          >
                            <FiEye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditOrder(order.id)}
                            className="p-2 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                            title="Edit Order"
                          >
                            <FiEdit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            className="p-2 text-gray-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                            title="Delete Order"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                          <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all">
                            <FiMoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      
                      {/* Expanded Details */}
                      <AnimatePresence>
                        {expandedOrder === order.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 pl-8 border-l-2 border-indigo-200"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-semibold text-gray-900 mb-2">Order Items</h4>
                                <div className="space-y-2">
                                  {order.items.map((item, idx) => (
                                    <div key={item.id} className="flex justify-between items-center p-2 rounded-lg bg-gray-50">
                                      <div>
                                        <div className="font-medium">{item.name}</div>
                                        <div className="text-sm text-gray-500">SKU: {item.sku}</div>
                                      </div>
                                      <div className="text-right">
                                        <div className="font-semibold">${item.price.toFixed(2)}</div>
                                        <div className="text-sm text-gray-500">Qty: {item.quantity}</div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <h4 className="font-semibold text-gray-900 mb-2">Shipping & Payment</h4>
                                <div className="space-y-3">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Shipping Method:</span>
                                    <span className="font-medium">{order.shipping.method}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Carrier:</span>
                                    <span className="font-medium">{order.shipping.carrier || 'Not Assigned'}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Payment Status:</span>
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                      order.payment.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                                      order.payment.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                                      'bg-rose-100 text-rose-800'
                                    }`}>
                                      {order.payment.status.toUpperCase()}
                                    </span>
                                  </div>
                                  {order.shipping.estimatedDelivery && (
                                    <div className="flex justify-between">
                                      <span className="text-gray-600">Estimated Delivery:</span>
                                      <span className="font-medium">
                                        {new Date(order.shipping.estimatedDelivery).toLocaleDateString()}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {filteredOrders.length === 0 && (
            <div className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-r from-gray-200 to-gray-300 flex items-center justify-center">
                  <FiClipboard className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">No orders found</h3>
                <p className="text-gray-600 mb-6">
                  {searchTerm || statusFilter !== 'all' || warehouseFilter !== 'all' || dateFilter !== 'all'
                    ? "Try adjusting your search or filters to find what you're looking for."
                    : "Get started by creating your first order."}
                </p>
                <button
                  onClick={handleCreateOrder}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all shadow-md"
                >
                  <FiPlus className="w-5 h-5" />
                  Create Your First Order
                </button>
              </div>
            </div>
          )}

          {/* Pagination */}
          {filteredOrders.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-sm text-gray-700">
                  Showing <span className="font-semibold">1</span> to{" "}
                  <span className="font-semibold">{filteredOrders.length}</span> of{" "}
                  <span className="font-semibold">{orders.length}</span>{" "}
                  orders
                </div>
                <div className="flex items-center gap-2">
                  <button className="px-4 py-2 rounded-xl border border-gray-300 hover:bg-white transition-all text-sm font-medium">
                    Previous
                  </button>
                  <button className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium shadow-sm">
                    1
                  </button>
                  <button className="px-4 py-2 rounded-xl border border-gray-300 hover:bg-white transition-all text-sm font-medium">
                    2
                  </button>
                  <button className="px-4 py-2 rounded-xl border border-gray-300 hover:bg-white transition-all text-sm font-medium">
                    3
                  </button>
                  <button className="px-4 py-2 rounded-xl border border-gray-300 hover:bg-white transition-all text-sm font-medium">
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Quick Analytics & Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <div className="glass-card rounded-2xl p-6 hover-lift">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <FiActivity className="w-5 h-5 text-emerald-600" />
                Order Analytics
              </h3>
              <FiPieChart className="w-5 h-5 text-gray-400" />
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Processing Time</span>
                  <span className="font-semibold">2.4 days avg</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full" style={{ width: '75%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">On-time Delivery</span>
                  <span className="font-semibold">94.2%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-green-500 rounded-full" style={{ width: '94%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Customer Satisfaction</span>
                  <span className="font-semibold">4.8/5</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full" style={{ width: '96%' }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 hover-lift">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <FiBell className="w-5 h-5 text-amber-600" />
                Alerts & Notifications
              </h3>
              <span className="px-2 py-1 bg-rose-100 text-rose-700 text-xs font-semibold rounded-full">3 New</span>
            </div>
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                <div className="flex items-center gap-2 mb-1">
                  <FiAlertTriangle className="w-4 h-4 text-amber-600" />
                  <span className="font-medium text-amber-800">Payment Failed</span>
                </div>
                <p className="text-sm text-amber-700">Order ORD-2024-004 requires attention</p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
                <div className="flex items-center gap-2 mb-1">
                  <FiClock className="w-4 h-4 text-blue-600" />
                  <span className="font-medium text-blue-800">Shipping Delay</span>
                </div>
                <p className="text-sm text-blue-700">2 orders affected by carrier delays</p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200">
                <div className="flex items-center gap-2 mb-1">
                  <FiTrendingUp className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium text-emerald-800">Performance Up</span>
                </div>
                <p className="text-sm text-emerald-700">Order processing efficiency +12% this week</p>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 hover-lift">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <FiCornerUpRight className="w-5 h-5 text-purple-600" />
                Quick Actions
              </h3>
              <FiToggleRight className="w-5 h-5 text-gray-400" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 hover:from-blue-100 hover:to-indigo-100 transition-all text-center group">
                <FiTruck className="w-6 h-6 text-blue-600 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-blue-900">Process Shipping</span>
              </button>
              <button className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200 hover:from-emerald-100 hover:to-green-100 transition-all text-center group">
                <FiPackage className="w-6 h-6 text-emerald-600 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-emerald-900">Check Inventory</span>
              </button>
              <button className="p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 hover:from-purple-100 hover:to-pink-100 transition-all text-center group">
                <FiDollarSign className="w-6 h-6 text-purple-600 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-purple-900">Process Payments</span>
              </button>
              <button className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 hover:from-amber-100 hover:to-orange-100 transition-all text-center group">
                <FiPrinter className="w-6 h-6 text-amber-600 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-amber-900">Print Reports</span>
              </button>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200">
              <button className="w-full py-3 rounded-xl bg-gradient-to-r from-gray-900 to-gray-800 text-white hover:shadow-lg transition-all text-sm font-semibold">
                Generate Weekly Report
              </button>
            </div>
          </div>
        </motion.div>

        {/* Footer */}
        <div className="text-center py-6 text-sm text-gray-500">
          <p>© 2024 Order Management System • Last updated: Today, 2:45 PM • <span className="text-emerald-600">System Status: Operational</span></p>
          <p className="mt-1">Showing real-time data from 8 warehouses • Auto-refresh in 30s</p>
        </div>
      </div>
    </div>
  );
}