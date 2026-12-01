import React, { useState, useEffect, useContext } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    InputNumber,
    message,
    Tag,
    Popconfirm,
} from 'antd';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    CloseOutlined,
    MedicineBoxOutlined,
    ExperimentOutlined,
    TagOutlined,
    InboxOutlined,
    DollarOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

const Medicines = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 7, total: 0 });
    const { user } = useContext(AuthContext);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedMedicine, setSelectedMedicine] = useState(null);
    const [form] = Form.useForm();
    const [editForm] = Form.useForm();

    const isAdmin = user?.role === 'ROLE_ADMIN';

    const fetchData = async (page = 1, size = 7) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/medicines/page?page=${page}&size=${size}`);
            setData(res.data);
            setPagination({
                current: res.currentPage,
                pageSize: res.pageSize,
                total: res.totalElements,
            });
        } catch (error) {
            message.error('Lỗi khi tải kho thuốc');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreate = async (values) => {
        try {
            await axiosClient.post('/medicines', values);
            message.success('Thêm thuốc thành công!');
            setIsCreateModalOpen(false);
            form.resetFields();
            fetchData(1, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi thêm thuốc');
        }
    };

    const openEditModal = (record) => {
        setSelectedMedicine(record);
        editForm.setFieldsValue(record);
        setIsEditModalOpen(true);
    };

    const handleUpdate = async (values) => {
        try {
            await axiosClient.put(`/medicines/${selectedMedicine.id}`, values);
            message.success('Cập nhật thuốc thành công!');
            setIsEditModalOpen(false);
            setSelectedMedicine((prev) => (prev ? { ...prev, ...values } : null));
            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi cập nhật thuốc');
        }
    };

    const handleDelete = async (id) => {
        try {
            await axiosClient.delete(`/medicines/${id}`);
            message.success('Đã xóa thuốc!');
            if (selectedMedicine?.id === id) {
                setSelectedMedicine(null);
            }
            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi xóa thuốc');
        }
    };

    const getStockTag = (stockQuantity, unit) => {
        const qty = stockQuantity ?? 0;
        let style = { bg: '#ecfdf5', color: '#059669' };
        if (qty === 0) {
            style = { bg: '#fef2f2', color: '#dc2626' };
        } else if (qty <= 10) {
            style = { bg: '#fffbeb', color: '#d97706' };
        }

        return (
            <Tag
                style={{
                    backgroundColor: style.bg,
                    color: style.color,
                    border: 'none',
                    borderRadius: '12px',
                    padding: '2px 12px',
                    fontWeight: 600,
                    margin: 0,
                }}
            >
                {qty.toLocaleString()} {unit || ''}
            </Tag>
        );
    };

    const columns = [
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    TÊN THUỐC
                </span>
            ),
            dataIndex: 'name',
            key: 'name',
            render: (name, record) => {
                const isSelected = selectedMedicine?.id === record.id;
                return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                            style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '10px',
                                backgroundColor: isSelected ? '#42a874' : '#f0fdf4',
                                color: isSelected ? '#ffffff' : '#2f855a',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '16px',
                                flexShrink: 0,
                                transition: 'all 0.2s',
                            }}
                        >
                            <MedicineBoxOutlined />
                        </div>
                        <div>
                            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '14px' }}>
                                {name}
                            </div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                Mã thuốc: #TH_{String(record.id).padStart(3, '0')}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    HOẠT CHẤT
                </span>
            ),
            dataIndex: 'activeIngredient',
            key: 'activeIngredient',
            render: (val) => (
                <span style={{ color: '#475569', fontSize: '13.5px' }}>
                    {val || 'Chưa cập nhật'}
                </span>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    ĐƠN VỊ
                </span>
            ),
            dataIndex: 'unit',
            key: 'unit',
            width: 110,
            render: (unit) => (
                <Tag
                    style={{
                        backgroundColor: '#f1f5f9',
                        color: '#475569',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '2px 10px',
                        fontWeight: 500,
                    }}
                >
                    {unit}
                </Tag>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    TỒN KHO
                </span>
            ),
            dataIndex: 'stockQuantity',
            key: 'stockQuantity',
            width: 140,
            render: (stockQuantity, record) => getStockTag(stockQuantity, record.unit),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    GIÁ BÁN
                </span>
            ),
            dataIndex: 'price',
            key: 'price',
            width: 150,
            render: (val) => (
                <span style={{ fontWeight: 700, color: '#2f855a', fontSize: '13.5px' }}>
                    {(val || 0).toLocaleString()} đ
                </span>
            ),
        },
    ];

    return (
        <div>
            {/* CSS tùy chỉnh bảng đồng bộ SmartClinic */}
            <style>{`
                .smart-medicine-table .ant-table-thead > tr > th {
                    background: #ffffff !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                    padding: 12px 16px !important;
                }
                .smart-medicine-table .ant-table-tbody > tr > td {
                    border-bottom: 1px solid #f8fafc !important;
                    padding: 14px 16px !important;
                }
                .smart-medicine-row {
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                .smart-medicine-row:hover > td {
                    background-color: #f8fafc !important;
                }
                .smart-medicine-row-selected > td {
                    background-color: #ecfdf5 !important;
                }
                .smart-medicine-row-selected:hover > td {
                    background-color: #d1fae5 !important;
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
                <div>
                    <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                        Quản lý Kho thuốc
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                        Danh mục dược phẩm, thành phần hoạt chất, số lượng tồn kho và đơn giá niêm yết
                    </p>
                </div>

                {isAdmin && (
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        size="large"
                        onClick={() => setIsCreateModalOpen(true)}
                        style={{
                            borderRadius: '8px',
                            fontWeight: 600,
                            boxShadow: '0 2px 6px rgba(66, 168, 116, 0.25)',
                        }}
                    >
                        Thêm Thuốc Mới
                    </Button>
                )}
            </div>

            {/* BỐ CỤC CHÍNH: DANH SÁCH BÊN TRÁI + CHI TIẾT BÊN PHẢI */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* CỘT TRÁI: BẢNG DANH SÁCH THUỐC */}
                <div
                    style={{
                        flex: 1,
                        minWidth: 0,
                        border: '1px solid #eef2f6',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        backgroundColor: '#ffffff',
                    }}
                >
                    <Table
                        className="smart-medicine-table"
                        columns={columns}
                        dataSource={data}
                        rowKey="id"
                        bordered={false}
                        pagination={{
                            ...pagination,
                            style: { padding: '0 16px' },
                        }}
                        loading={loading}
                        onChange={(newPag) => fetchData(newPag.current, newPag.pageSize)}
                        rowClassName={(record) =>
                            selectedMedicine?.id === record.id
                                ? 'smart-medicine-row smart-medicine-row-selected'
                                : 'smart-medicine-row'
                        }
                        onRow={(record) => ({
                            onClick: () => setSelectedMedicine(record),
                        })}
                    />
                </div>

                {/* CỘT PHẢI: PANEL CHI TIẾT THUỐC (MỞ KHI BẤM VÀO HÀNG) */}
                {selectedMedicine && (
                    <div
                        style={{
                            width: '340px',
                            flexShrink: 0,
                            border: '1px solid #e2e8f0',
                            borderRadius: '14px',
                            padding: '20px',
                            backgroundColor: '#ffffff',
                            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
                            position: 'sticky',
                            top: '88px',
                        }}
                    >
                        {/* Tiêu đề & nút đóng */}
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '16px',
                            }}
                        >
                            <span style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
                                Chi tiết Dược phẩm
                            </span>
                            <Button
                                type="text"
                                shape="circle"
                                size="small"
                                icon={<CloseOutlined style={{ fontSize: '12px', color: '#64748b' }} />}
                                onClick={() => setSelectedMedicine(null)}
                            />
                        </div>

                        {/* Biểu tượng & Tên thuốc nổi bật */}
                        <div style={{ textAlign: 'center', padding: '8px 0 18px 0' }}>
                            <div
                                style={{
                                    width: '64px',
                                    height: '64px',
                                    borderRadius: '50%',
                                    backgroundColor: '#ecfdf5',
                                    color: '#2f855a',
                                    border: '2px solid #42a874',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '26px',
                                    marginBottom: '12px',
                                }}
                            >
                                <MedicineBoxOutlined />
                            </div>

                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                                {selectedMedicine.name}
                            </div>

                            <div style={{ margin: '8px 0' }}>
                                {getStockTag(
                                    selectedMedicine.stockQuantity,
                                    selectedMedicine.unit
                                )}
                            </div>

                            <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>
                                Mã thuốc: #TH_{String(selectedMedicine.id).padStart(3, '0')}
                            </div>
                        </div>

                        {/* Thông tin chi tiết từng dòng */}
                        <div style={{ borderTop: '1px solid #f1f5f9' }}>
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '12px',
                                    padding: '12px 0',
                                    borderBottom: '1px solid #f1f5f9',
                                    fontSize: '13.5px',
                                }}
                            >
                                <span
                                    style={{
                                        color: '#64748b',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        flexShrink: 0,
                                    }}
                                >
                                    <ExperimentOutlined /> Hoạt chất
                                </span>
                                <span
                                    style={{
                                        fontWeight: 600,
                                        color: '#1e293b',
                                        textAlign: 'right',
                                    }}
                                >
                                    {selectedMedicine.activeIngredient || 'Chưa cập nhật'}
                                </span>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '12px 0',
                                    borderBottom: '1px solid #f1f5f9',
                                    fontSize: '13.5px',
                                }}
                            >
                                <span
                                    style={{
                                        color: '#64748b',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                    }}
                                >
                                    <TagOutlined /> Đơn vị tính
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedMedicine.unit}
                                </span>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '12px 0',
                                    borderBottom: '1px solid #f1f5f9',
                                    fontSize: '13.5px',
                                }}
                            >
                                <span
                                    style={{
                                        color: '#64748b',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                    }}
                                >
                                    <InboxOutlined /> Số lượng tồn
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {(selectedMedicine.stockQuantity ?? 0).toLocaleString()}{' '}
                                    {selectedMedicine.unit}
                                </span>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '12px 0',
                                    fontSize: '13.5px',
                                }}
                            >
                                <span
                                    style={{
                                        color: '#64748b',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                    }}
                                >
                                    <DollarOutlined /> Giá bán
                                </span>
                                <span style={{ fontWeight: 700, color: '#2f855a', fontSize: '15px' }}>
                                    {(selectedMedicine.price || 0).toLocaleString()} VNĐ
                                </span>
                            </div>
                        </div>

                        {/* Nút Chỉnh sửa & Xóa ở đáy Panel (Chỉ Admin) */}
                        {isAdmin && (
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
                                    gap: '10px',
                                    marginTop: '16px',
                                    paddingTop: '14px',
                                    borderTop: '1px solid #f1f5f9',
                                }}
                            >
                                <Button
                                    icon={<EditOutlined />}
                                    onClick={() => openEditModal(selectedMedicine)}
                                    style={{
                                        borderRadius: '8px',
                                        height: '38px',
                                        backgroundColor: '#f8fafc',
                                        borderColor: '#e2e8f0',
                                        color: '#334155',
                                        fontWeight: 500,
                                    }}
                                >
                                    Chỉnh sửa
                                </Button>

                                <Popconfirm
                                    title="Xóa thuốc"
                                    description="Bạn có chắc chắn muốn xóa thuốc này?"
                                    onConfirm={() => handleDelete(selectedMedicine.id)}
                                    okText="Xóa"
                                    cancelText="Hủy"
                                    placement="topRight"
                                >
                                    <Button
                                        icon={<DeleteOutlined />}
                                        style={{
                                            borderRadius: '8px',
                                            height: '38px',
                                            backgroundColor: '#fef2f2',
                                            borderColor: '#fecaca',
                                            color: '#dc2626',
                                            fontWeight: 500,
                                        }}
                                    >
                                        Xóa thuốc
                                    </Button>
                                </Popconfirm>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Modal Thêm Thuốc Mới */}
            <Modal
                title="Thêm Thuốc Mới"
                open={isCreateModalOpen}
                onCancel={() => setIsCreateModalOpen(false)}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleCreate}>
                    <Form.Item name="name" label="Tên thuốc" rules={[{ required: true }]}>
                        <Input placeholder="VD: Paracetamol 500mg" />
                    </Form.Item>
                    <Form.Item name="activeIngredient" label="Hoạt chất">
                        <Input placeholder="VD: Paracetamol" />
                    </Form.Item>
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1.2fr 1fr',
                            gap: '12px',
                        }}
                    >
                        <Form.Item name="unit" label="Đơn vị tính" rules={[{ required: true }]}>
                            <Input placeholder="VD: Viên, Hộp" />
                        </Form.Item>
                        <Form.Item
                            name="price"
                            label="Giá bán (VNĐ)"
                            rules={[{ required: true }]}
                        >
                            <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item
                            name="stockQuantity"
                            label="Tồn kho"
                            rules={[{ required: true }]}
                        >
                            <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                    </div>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Lưu Thuốc
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Modal Sửa Thuốc */}
            <Modal
                title="Sửa Thuốc"
                open={isEditModalOpen}
                onCancel={() => setIsEditModalOpen(false)}
                footer={null}
            >
                <Form form={editForm} layout="vertical" onFinish={handleUpdate}>
                    <Form.Item name="name" label="Tên thuốc" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="activeIngredient" label="Hoạt chất">
                        <Input />
                    </Form.Item>
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1.2fr 1fr',
                            gap: '12px',
                        }}
                    >
                        <Form.Item name="unit" label="Đơn vị tính" rules={[{ required: true }]}>
                            <Input />
                        </Form.Item>
                        <Form.Item
                            name="price"
                            label="Giá bán (VNĐ)"
                            rules={[{ required: true }]}
                        >
                            <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item
                            name="stockQuantity"
                            label="Tồn kho"
                            rules={[{ required: true }]}
                        >
                            <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                    </div>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Cập Nhật
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Medicines;