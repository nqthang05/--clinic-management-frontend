import React, { useState, useEffect, useContext, useRef } from 'react';
import {
    Button,
    Modal,
    Form,
    Select,
    message,
    Spin,
    Pagination,
    Empty,
} from 'antd';
import {
    DollarOutlined,
    FileAddOutlined,
    ClockCircleOutlined,
    CheckCircleOutlined,
    CreditCardOutlined,
    WalletOutlined,
    MedicineBoxOutlined,
    SolutionOutlined,
    CalendarOutlined,
    CloseOutlined,
    FileTextOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

const Invoices = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 6, total: 0 });
    const { user } = useContext(AuthContext);

    // Tab lọc nhanh trên danh sách hiện tại: 'ALL' | 'UNPAID' | 'PAID'
    const [activeTab, setActiveTab] = useState('ALL');

    // Modal tạo hóa đơn tự động
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [form] = Form.useForm();

    // Modal Phiếu Thanh Toán Viện Phi (thay thế Popconfirm cũ)
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [paying, setPaying] = useState(false);

    // --- STATE CHO TÌM KIẾM LỊCH HẸN ĐỘNG ---
    const [appointmentOptions, setAppointmentOptions] = useState([]);
    const [fetchingAppointments, setFetchingAppointments] = useState(false);
    const debounceTimeout = useRef(null);

    const canManageInvoice =
        user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_RECEPTIONIST';

    const fetchData = async (page = 1, size = 6) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/invoices/page?page=${page}&size=${size}`);
            setData(res.data);
            setPagination({
                current: res.currentPage,
                pageSize: res.pageSize,
                total: res.totalElements,
            });
        } catch (error) {
            message.error('Lỗi tải hóa đơn');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    // --- HÀM TÌM KIẾM LỊCH HẸN ĐỘNG ---
    const searchAppointment = (keyword) => {
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        if (!keyword) {
            setAppointmentOptions([]);
            return;
        }

        debounceTimeout.current = setTimeout(async () => {
            setFetchingAppointments(true);
            try {
                const res = await axiosClient.get(`/appointments/search?keyword=${keyword}`);
                const options = res.map((a) => ({
                    value: a.id,
                    label: `Mã Lịch: ${a.id} - BN: ${a.patientName} (Ngày: ${a.appointmentDate})`,
                }));
                setAppointmentOptions(options);
            } catch (e) {
                console.error('Lỗi tìm lịch hẹn', e);
            }
            setFetchingAppointments(false);
        }, 500);
    };

    const handleGenerate = async (values) => {
        try {
            await axiosClient.post(`/invoices/generate/${values.appointmentId}`);
            message.success('Xuất hóa đơn thành công!');
            setIsCreateModalOpen(false);
            form.resetFields();
            setAppointmentOptions([]);
            fetchData(1, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lịch hẹn đã có hóa đơn hoặc bị lỗi!');
        }
    };

    const openPaymentModal = (invoice) => {
        setSelectedInvoice(invoice);
        setPaymentMethod(invoice.paymentMethod || 'CASH');
    };

    const handlePay = async (invoiceId, method) => {
        setPaying(true);
        try {
            await axiosClient.put(`/invoices/${invoiceId}/pay?method=${method}`);
            message.success('Thanh toán thành công!');
            setSelectedInvoice(null);
            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi thanh toán');
        }
        setPaying(false);
    };

    const formatCurrency = (amount) => `${(amount || 0).toLocaleString()} đ`;

    const getPaymentMethodLabel = (method) => {
        if (method === 'CASH') return 'Tiền mặt';
        if (method === 'BANK_TRANSFER') return 'Chuyển khoản';
        return 'Chưa thanh toán';
    };

    // Lọc danh sách theo Tab đang chọn
    const unpaidCount = data.filter((item) => item.status === 'UNPAID').length;
    const paidCount = data.filter((item) => item.status === 'PAID').length;

    const filteredData = data.filter((item) => {
        if (activeTab === 'UNPAID') return item.status === 'UNPAID';
        if (activeTab === 'PAID') return item.status === 'PAID';
        return true;
    });

    return (
        <div>
            {/* CSS tùy chỉnh thẻ hóa đơn & Modal Phiếu Thanh Toán */}
            <style>{`
                .smart-invoice-card {
                    background: #ffffff;
                    border: 1px solid #eef2f6;
                    border-radius: 14px;
                    padding: 18px 20px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    transition: all 0.2s ease;
                    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.03);
                }
                .smart-invoice-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.06);
                }
                .smart-invoice-card-unpaid {
                    background: linear-gradient(180deg, #fffdf7 0%, #ffffff 45%);
                    border-color: #fde68a;
                }
                .smart-invoice-card-paid {
                    background: #ffffff;
                    border-color: #e2e8f0;
                }
                .payment-method-box {
                    flex: 1;
                    padding: 12px 14px;
                    border-radius: 10px;
                    border: 1.5px solid #e2e8f0;
                    background: #ffffff;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    cursor: pointer;
                    font-weight: 600;
                    font-size: 13.5px;
                    color: #475569;
                    transition: all 0.2s ease;
                }
                .payment-method-box:hover {
                    border-color: #f59e0b;
                    color: #b45309;
                }
                .payment-method-box-active {
                    border-color: #f59e0b !important;
                    background-color: #fffbeb !important;
                    color: #b45309 !important;
                    box-shadow: 0 2px 6px rgba(245, 158, 11, 0.15);
                }
                .smart-receipt-modal .ant-modal-content {
                    padding: 0 !important;
                    overflow: hidden;
                    border-radius: 14px !important;
                }
            `}</style>

            {/* HEADER TRANG */}
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '22px',
                    flexWrap: 'wrap',
                    gap: '12px',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                        style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '10px',
                            backgroundColor: '#ecfdf5',
                            color: '#2f855a',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '20px',
                        }}
                    >
                        <DollarOutlined />
                    </div>
                    <div>
                        <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                            Viện phí & Hóa đơn
                        </h2>
                        <p style={{ fontSize: '13.5px', color: '#64748b', margin: '2px 0 0 0' }}>
                            Quản lý thanh toán ca khám, xuất hóa đơn và đối soát doanh thu
                        </p>
                    </div>
                </div>

                {canManageInvoice && (
                    <Button
                        type="primary"
                        icon={<FileAddOutlined />}
                        size="large"
                        onClick={() => setIsCreateModalOpen(true)}
                        style={{
                            borderRadius: '8px',
                            fontWeight: 600,
                            boxShadow: '0 2px 6px rgba(66, 168, 116, 0.25)',
                        }}
                    >
                        Tạo Hóa Đơn Tự Động
                    </Button>
                )}
            </div>

            {/* THANH TAB CHUYỂN TRẠNG THÁI (TẤT CẢ / CHỜ THU TIỀN / LỊCH SỬ HÓA ĐƠN) */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '20px',
                    flexWrap: 'wrap',
                }}
            >
                <button
                    type="button"
                    onClick={() => setActiveTab('ALL')}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: activeTab === 'ALL' ? 'none' : '1px solid #e2e8f0',
                        backgroundColor: activeTab === 'ALL' ? '#42a874' : '#ffffff',
                        color: activeTab === 'ALL' ? '#ffffff' : '#475569',
                        fontWeight: 600,
                        fontSize: '13.5px',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                    }}
                >
                    <FileTextOutlined />
                    <span>Tất cả hóa đơn</span>
                    <span
                        style={{
                            padding: '1px 8px',
                            borderRadius: '10px',
                            fontSize: '12px',
                            backgroundColor:
                                activeTab === 'ALL' ? 'rgba(255,255,255,0.25)' : '#f1f5f9',
                            color: activeTab === 'ALL' ? '#ffffff' : '#64748b',
                        }}
                    >
                        {data.length}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('UNPAID')}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: activeTab === 'UNPAID' ? 'none' : '1px solid #e2e8f0',
                        backgroundColor: activeTab === 'UNPAID' ? '#f59e0b' : '#ffffff',
                        color: activeTab === 'UNPAID' ? '#ffffff' : '#475569',
                        fontWeight: 600,
                        fontSize: '13.5px',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                    }}
                >
                    <ClockCircleOutlined />
                    <span>Chờ thu tiền</span>
                    <span
                        style={{
                            padding: '1px 8px',
                            borderRadius: '10px',
                            fontSize: '12px',
                            backgroundColor:
                                activeTab === 'UNPAID' ? 'rgba(255,255,255,0.28)' : '#fef3c7',
                            color: activeTab === 'UNPAID' ? '#ffffff' : '#b45309',
                        }}
                    >
                        {unpaidCount}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('PAID')}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: activeTab === 'PAID' ? 'none' : '1px solid #e2e8f0',
                        backgroundColor: activeTab === 'PAID' ? '#10b981' : '#ffffff',
                        color: activeTab === 'PAID' ? '#ffffff' : '#475569',
                        fontWeight: 600,
                        fontSize: '13.5px',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                    }}
                >
                    <CheckCircleOutlined />
                    <span>Lịch sử Hóa đơn</span>
                    <span
                        style={{
                            padding: '1px 8px',
                            borderRadius: '10px',
                            fontSize: '12px',
                            backgroundColor:
                                activeTab === 'PAID' ? 'rgba(255,255,255,0.25)' : '#ecfdf5',
                            color: activeTab === 'PAID' ? '#ffffff' : '#059669',
                        }}
                    >
                        {paidCount}
                    </span>
                </button>
            </div>

            {/* LƯỚI THẺ HÓA ĐƠN */}
            <Spin spinning={loading}>
                {filteredData.length === 0 && !loading ? (
                    <div
                        style={{
                            padding: '48px 0',
                            border: '1px solid #eef2f6',
                            borderRadius: '12px',
                            backgroundColor: '#ffffff',
                        }}
                    >
                        <Empty description="Không có hóa đơn nào trong mục này" />
                    </div>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                            gap: '18px',
                        }}
                    >
                        {filteredData.map((record) => {
                            const isUnpaid = record.status === 'UNPAID';
                            return (
                                <div
                                    key={record.id}
                                    className={`smart-invoice-card ${
                                        isUnpaid
                                            ? 'smart-invoice-card-unpaid'
                                            : 'smart-invoice-card-paid'
                                    }`}
                                >
                                    <div>
                                        {/* Dòng trên cùng: Badge Mã ca khám / Hóa đơn + Trạng thái */}
                                        <div
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                marginBottom: '12px',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    display: 'inline-block',
                                                    padding: '3px 10px',
                                                    borderRadius: '8px',
                                                    fontSize: '12px',
                                                    fontWeight: 600,
                                                    backgroundColor: isUnpaid
                                                        ? '#fef3c7'
                                                        : '#ecfdf5',
                                                    color: isUnpaid ? '#b45309' : '#059669',
                                                }}
                                            >
                                                Mã ca khám: #{record.appointmentId}
                                            </span>

                                            <span
                                                style={{
                                                    fontSize: '12px',
                                                    fontWeight: 600,
                                                    color: isUnpaid ? '#d97706' : '#059669',
                                                }}
                                            >
                                                {isUnpaid ? 'Chưa thanh toán' : 'Đã thanh toán'}
                                            </span>
                                        </div>

                                        {/* Tiêu đề Hóa đơn */}
                                        <div
                                            style={{
                                                fontSize: '17px',
                                                fontWeight: 700,
                                                color: '#0f172a',
                                                marginBottom: '4px',
                                            }}
                                        >
                                            {record.patientName
                                                ? record.patientName
                                                : `Hóa đơn #HD_${String(record.id).padStart(3, '0')}`}
                                        </div>

                                        <div
                                            style={{
                                                fontSize: '12.5px',
                                                color: '#64748b',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '10px',
                                                marginBottom: '14px',
                                            }}
                                        >
                                            <span>Mã HĐ: #{record.id}</span>
                                            {!isUnpaid && record.paymentMethod && (
                                                <span>
                                                    • {getPaymentMethodLabel(record.paymentMethod)}
                                                </span>
                                            )}
                                        </div>

                                        {/* Chi tiết Tiền khám & Tiền thuốc */}
                                        <div
                                            style={{
                                                borderTop: '1px dashed #e2e8f0',
                                                borderBottom: '1px dashed #e2e8f0',
                                                padding: '10px 0',
                                                marginBottom: '14px',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '6px',
                                                fontSize: '13px',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    color: '#475569',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                    }}
                                                >
                                                    <SolutionOutlined style={{ color: '#42a874' }} />
                                                    Tiền khám:
                                                </span>
                                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                    {formatCurrency(record.consultationFee)}
                                                </span>
                                            </div>

                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    color: '#475569',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                    }}
                                                >
                                                    <MedicineBoxOutlined
                                                        style={{ color: '#42a874' }}
                                                    />
                                                    Tiền thuốc:
                                                </span>
                                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                    {formatCurrency(record.medicineFee)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Tổng cộng */}
                                        <div
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                marginBottom: '16px',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    fontSize: '13px',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                }}
                                            >
                                                Tổng cộng:
                                            </span>
                                            <span
                                                style={{
                                                    fontSize: '18px',
                                                    fontWeight: 700,
                                                    color: isUnpaid ? '#d97706' : '#059669',
                                                }}
                                            >
                                                {formatCurrency(record.totalAmount)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Nút hành động ở đáy thẻ */}
                                    {isUnpaid ? (
                                        <Button
                                            block
                                            icon={<DollarOutlined />}
                                            onClick={() => openPaymentModal(record)}
                                            style={{
                                                height: '40px',
                                                borderRadius: '9px',
                                                backgroundColor: '#f59e0b',
                                                borderColor: '#f59e0b',
                                                color: '#ffffff',
                                                fontWeight: 600,
                                                boxShadow: '0 2px 6px rgba(245, 158, 11, 0.25)',
                                            }}
                                        >
                                            Lập Hóa đơn Thu tiền
                                        </Button>
                                    ) : (
                                        <Button
                                            block
                                            icon={<CheckCircleOutlined />}
                                            onClick={() => openPaymentModal(record)}
                                            style={{
                                                height: '40px',
                                                borderRadius: '9px',
                                                backgroundColor: '#f0fdf4',
                                                borderColor: '#bbf7d0',
                                                color: '#15803d',
                                                fontWeight: 600,
                                            }}
                                        >
                                            Đã hoàn tất • Xem phiếu thu
                                        </Button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </Spin>

            {/* Phân trang */}
            {pagination.total > 0 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '22px' }}>
                    <Pagination
                        current={pagination.current}
                        pageSize={pagination.pageSize}
                        total={pagination.total}
                        onChange={(page, pageSize) => fetchData(page, pageSize)}
                    />
                </div>
            )}

            {/* Modal Tạo Hóa Đơn Từ Lịch Hẹn */}
            <Modal
                title="Tạo Hóa Đơn Từ Lịch Hẹn"
                open={isCreateModalOpen}
                onCancel={() => setIsCreateModalOpen(false)}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleGenerate}>
                    <Form.Item
                        name="appointmentId"
                        label="Tìm Lịch Hẹn"
                        rules={[{ required: true, message: 'Vui lòng chọn Lịch hẹn' }]}
                    >
                        <Select
                            showSearch
                            placeholder="Gõ tên hoặc SĐT bệnh nhân để xuất hóa đơn..."
                            filterOption={false}
                            onSearch={searchAppointment}
                            notFoundContent={
                                fetchingAppointments ? <Spin size="small" /> : 'Không tìm thấy lịch hẹn'
                            }
                            options={appointmentOptions}
                        />
                    </Form.Item>

                    <div
                        style={{
                            color: '#64748b',
                            fontSize: '13px',
                            backgroundColor: '#f8fafc',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            marginBottom: 20,
                        }}
                    >
                        Hệ thống sẽ tự động tổng hợp phí khám của Bác sĩ và tiền thuốc từ Bệnh án của
                        lịch hẹn này.
                    </div>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Xuất Hóa Đơn
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* MODAL PHIẾU THANH TOÁN VIỆN PHÍ (GIỐNG ẢNH 2) */}
            <Modal
                className="smart-receipt-modal"
                open={!!selectedInvoice}
                onCancel={() => setSelectedInvoice(null)}
                footer={null}
                closable={false}
                width={480}
            >
                {selectedInvoice && (
                    <div>
                        {/* Thanh tiêu đề vàng cam / xanh ngọc tùy trạng thái */}
                        <div
                            style={{
                                backgroundColor:
                                    selectedInvoice.status === 'UNPAID' ? '#f59e0b' : '#42a874',
                                padding: '16px 22px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                color: '#ffffff',
                            }}
                        >
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    fontSize: '16px',
                                    fontWeight: 700,
                                }}
                            >
                                <DollarOutlined />
                                <span>
                                    {selectedInvoice.status === 'UNPAID'
                                        ? 'Phiếu Thanh Toán Viện Phi'
                                        : 'Chi Tiết Phiếu Thu Viện Phí'}
                                </span>
                            </div>
                            <CloseOutlined
                                onClick={() => setSelectedInvoice(null)}
                                style={{ cursor: 'pointer', fontSize: '14px', opacity: 0.9 }}
                            />
                        </div>

                        {/* Nội dung phiếu thanh toán */}
                        <div style={{ padding: '20px 24px' }}>
                            {/* Thông tin định danh */}
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px',
                                    fontSize: '13.5px',
                                    color: '#64748b',
                                    marginBottom: '16px',
                                }}
                            >
                                {selectedInvoice.patientName && (
                                    <div>
                                        Bệnh nhân:{' '}
                                        <strong style={{ color: '#0f172a' }}>
                                            {selectedInvoice.patientName}
                                        </strong>
                                    </div>
                                )}
                                <div>
                                    Mã hóa đơn:{' '}
                                    <strong style={{ color: '#0f172a' }}>
                                        #HD_{String(selectedInvoice.id).padStart(3, '0')}
                                    </strong>
                                </div>
                                <div>
                                    Mã ca khám:{' '}
                                    <strong style={{ color: '#0f172a' }}>
                                        #{selectedInvoice.appointmentId}
                                    </strong>
                                </div>
                            </div>

                            {/* Bảng chi tiết khoản thu */}
                            <div
                                style={{
                                    border: '1px solid #f1f5f9',
                                    borderRadius: '10px',
                                    overflow: 'hidden',
                                    marginBottom: '14px',
                                }}
                            >
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        padding: '10px 14px',
                                        backgroundColor: '#f8fafc',
                                        fontSize: '12.5px',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        borderBottom: '1px solid #f1f5f9',
                                    }}
                                >
                                    <span>Nội dung</span>
                                    <span>Thành tiền</span>
                                </div>

                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        padding: '12px 14px',
                                        fontSize: '13.5px',
                                        color: '#334155',
                                        borderBottom: '1px solid #f8fafc',
                                    }}
                                >
                                    <span>Phí khám bệnh lâm sàng</span>
                                    <span style={{ fontWeight: 600 }}>
                                        {formatCurrency(selectedInvoice.consultationFee)}
                                    </span>
                                </div>

                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        padding: '12px 14px',
                                        fontSize: '13.5px',
                                        color: '#334155',
                                    }}
                                >
                                    <span>Chi phí thuốc theo đơn</span>
                                    <span style={{ fontWeight: 600 }}>
                                        {formatCurrency(selectedInvoice.medicineFee)}
                                    </span>
                                </div>
                            </div>

                            {/* Khung Tổng thanh toán nổi bật */}
                            <div
                                style={{
                                    backgroundColor:
                                        selectedInvoice.status === 'UNPAID' ? '#fffbeb' : '#ecfdf5',
                                    borderRadius: '10px',
                                    padding: '14px 16px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '18px',
                                }}
                            >
                                <span
                                    style={{
                                        fontWeight: 700,
                                        fontSize: '13.5px',
                                        color: '#1e293b',
                                    }}
                                >
                                    TỔNG THANH TOÁN:
                                </span>
                                <span
                                    style={{
                                        fontWeight: 800,
                                        fontSize: '20px',
                                        color:
                                            selectedInvoice.status === 'UNPAID'
                                                ? '#d97706'
                                                : '#059669',
                                    }}
                                >
                                    {formatCurrency(selectedInvoice.totalAmount)}
                                </span>
                            </div>

                            {/* Chọn phương thức thanh toán (nếu chưa thanh toán) */}
                            {selectedInvoice.status === 'UNPAID' ? (
                                <div style={{ marginBottom: '20px' }}>
                                    <div
                                        style={{
                                            fontSize: '11.5px',
                                            fontWeight: 700,
                                            color: '#64748b',
                                            letterSpacing: '0.4px',
                                            marginBottom: '10px',
                                        }}
                                    >
                                        PHƯƠNG THỨC THANH TOÁN
                                    </div>
                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <div
                                            className={`payment-method-box ${
                                                paymentMethod === 'CASH'
                                                    ? 'payment-method-box-active'
                                                    : ''
                                            }`}
                                            onClick={() => setPaymentMethod('CASH')}
                                        >
                                            <WalletOutlined />
                                            <span>Tiền mặt</span>
                                        </div>

                                        <div
                                            className={`payment-method-box ${
                                                paymentMethod === 'BANK_TRANSFER'
                                                    ? 'payment-method-box-active'
                                                    : ''
                                            }`}
                                            onClick={() => setPaymentMethod('BANK_TRANSFER')}
                                        >
                                            <CreditCardOutlined />
                                            <span>Chuyển khoản</span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    style={{
                                        marginBottom: '20px',
                                        padding: '10px 14px',
                                        borderRadius: '8px',
                                        backgroundColor: '#f8fafc',
                                        fontSize: '13px',
                                        color: '#475569',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                    }}
                                >
                                    <span>Phương thức đã thanh toán:</span>
                                    <strong style={{ color: '#059669' }}>
                                        {getPaymentMethodLabel(selectedInvoice.paymentMethod)}
                                    </strong>
                                </div>
                            )}

                            {/* Nút Đóng & Xác nhận Thu tiền */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                                <Button
                                    onClick={() => setSelectedInvoice(null)}
                                    style={{
                                        borderRadius: '8px',
                                        height: '38px',
                                        padding: '0 18px',
                                        fontWeight: 500,
                                    }}
                                >
                                    Đóng
                                </Button>

                                {selectedInvoice.status === 'UNPAID' && (
                                    <Button
                                        loading={paying}
                                        icon={<DollarOutlined />}
                                        onClick={() =>
                                            handlePay(selectedInvoice.id, paymentMethod)
                                        }
                                        style={{
                                            borderRadius: '8px',
                                            height: '38px',
                                            padding: '0 20px',
                                            backgroundColor: '#f59e0b',
                                            borderColor: '#f59e0b',
                                            color: '#ffffff',
                                            fontWeight: 600,
                                        }}
                                    >
                                        Xác nhận Thu tiền
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default Invoices;