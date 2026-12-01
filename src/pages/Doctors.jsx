import React, { useState, useEffect, useContext } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    InputNumber,
    Select,
    message,
    Tag,
    Avatar,
    Popconfirm,
} from 'antd';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    CloseOutlined,
    SolutionOutlined,
    ClockCircleOutlined,
    DollarOutlined,
    CheckCircleOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

// Danh sách chuyên khoa chuẩn Y tế
const MEDICAL_SPECIALTIES = [
    'Nội khoa', 'Ngoại khoa', 'Nhi khoa', 'Sản phụ khoa',
    'Tai Mũi Họng', 'Răng Hàm Mặt', 'Da liễu', 'Nhãn khoa (Mắt)',
    'Thần kinh', 'Tim mạch', 'Cơ xương khớp', 'Tiêu hóa',
    'Hô hấp', 'Chẩn đoán hình ảnh', 'Xét nghiệm',
];

const Doctors = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 7, total: 0 });
    const { user } = useContext(AuthContext);

    // States quản lý Modal & Panel chi tiết
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);

    const [createForm] = Form.useForm();
    const [editForm] = Form.useForm();

    const isAdmin = user?.role === 'ROLE_ADMIN';

    const fetchData = async (page = 1, size = 7) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/doctors/page?page=${page}&size=${size}`);
            setData(res.data);
            setPagination({
                current: res.currentPage,
                pageSize: res.pageSize,
                total: res.totalElements,
            });
        } catch (error) {
            message.error('Lỗi khi tải danh sách Bác sĩ');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Lấy chữ cái đầu của tên bác sĩ
    const getNameInitial = (fullName) => {
        if (!fullName) return '?';
        const parts = fullName.trim().split(/\s+/);
        return parts[parts.length - 1].charAt(0).toUpperCase();
    };

    // ================= XỬ LÝ TẠO MỚI (ALL-IN-ONE) =================
    const handleCreate = async (values) => {
        try {
            // Bước 1: Gọi API tạo User trước (Role 3 là ROLE_DOCTOR)
            const userPayload = {
                username: values.username,
                password: values.password,
                fullName: values.fullName,
                email: values.email,
                phone: values.phone,
                roleId: 3,
            };

            const createdUser = await axiosClient.post('/users', userPayload);

            // Bước 2: Lấy UserID vừa tạo để gọi API tạo Doctor
            const doctorPayload = {
                userId: createdUser.id,
                specialty: values.specialty,
                experienceYears: values.experienceYears,
                consultationFee: values.consultationFee,
            };

            await axiosClient.post('/doctors', doctorPayload);

            message.success('Tạo hồ sơ Bác sĩ thành công!');
            setIsCreateModalOpen(false);
            createForm.resetFields();
            fetchData(1, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi khi tạo hồ sơ. Username/Email có thể đã tồn tại!');
        }
    };

    // ================= XỬ LÝ CẬP NHẬT =================
    const openEditModal = (record) => {
        setSelectedDoctor(record);
        editForm.setFieldsValue({
            userId: record.userId,
            specialty: record.specialty,
            experienceYears: record.experienceYears,
            consultationFee: record.consultationFee,
        });
        setIsEditModalOpen(true);
    };

    const handleUpdate = async (values) => {
        try {
            await axiosClient.put(`/doctors/${selectedDoctor.id}`, values);
            message.success('Cập nhật thông tin Bác sĩ thành công!');
            setIsEditModalOpen(false);
            setSelectedDoctor((prev) => (prev ? { ...prev, ...values } : null));
            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi khi cập nhật!');
        }
    };

    // ================= XỬ LÝ XÓA =================
    const handleDelete = async (id) => {
        try {
            await axiosClient.delete(`/doctors/${id}`);
            message.success('Đã xóa hồ sơ Bác sĩ!');
            if (selectedDoctor?.id === id) {
                setSelectedDoctor(null);
            }
            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi khi xóa!');
        }
    };

    const columns = [
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    BÁC SĨ
                </span>
            ),
            dataIndex: 'fullName',
            key: 'fullName',
            render: (text, record) => {
                const isSelected = selectedDoctor?.id === record.id;
                return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Avatar
                            size={38}
                            style={{
                                backgroundColor: isSelected ? '#42a874' : '#f1f5f9',
                                color: isSelected ? '#ffffff' : '#475569',
                                fontWeight: 600,
                                flexShrink: 0,
                                transition: 'all 0.2s',
                            }}
                        >
                            {getNameInitial(text)}
                        </Avatar>
                        <div>
                            <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '14px' }}>
                                BS. {text}
                            </div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                ID: #BS_{String(record.id).padStart(3, '0')}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    CHUYÊN KHOA
                </span>
            ),
            dataIndex: 'specialty',
            key: 'specialty',
            render: (specialty) => (
                <Tag
                    style={{
                        backgroundColor: '#eff6ff',
                        color: '#2563eb',
                        border: 'none',
                        borderRadius: '12px',
                        padding: '2px 12px',
                        fontWeight: 600,
                    }}
                >
                    {specialty}
                </Tag>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    KINH NGHIỆM
                </span>
            ),
            dataIndex: 'experienceYears',
            key: 'experienceYears',
            render: (y) => (
                <span style={{ color: '#334155', fontWeight: 500, fontSize: '13.5px' }}>
                    {y} năm
                </span>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    PHÍ KHÁM
                </span>
            ),
            dataIndex: 'consultationFee',
            key: 'consultationFee',
            render: (fee) => (
                <Tag
                    style={{
                        backgroundColor: '#fffbeb',
                        color: '#d97706',
                        border: 'none',
                        borderRadius: '12px',
                        padding: '2px 12px',
                        fontWeight: 600,
                    }}
                >
                    {(fee || 0).toLocaleString()} VNĐ
                </Tag>
            ),
        },
    ];

    return (
        <div>
            {/* CSS tùy chỉnh bảng đồng bộ SmartClinic */}
            <style>{`
                .smart-doctor-table .ant-table-thead > tr > th {
                    background: #ffffff !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                    padding: 12px 16px !important;
                }
                .smart-doctor-table .ant-table-tbody > tr > td {
                    border-bottom: 1px solid #f8fafc !important;
                    padding: 14px 16px !important;
                }
                .smart-doctor-row {
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                .smart-doctor-row:hover > td {
                    background-color: #f8fafc !important;
                }
                .smart-doctor-row-selected > td {
                    background-color: #ecfdf5 !important;
                }
                .smart-doctor-row-selected:hover > td {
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
                        Đội ngũ Bác sĩ
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                        Quản lý thông tin chuyên khoa, thâm niên công tác và biểu phí khám bệnh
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
                        Thêm Bác Sĩ Mới
                    </Button>
                )}
            </div>

            {/* BỐ CỤC CHÍNH: DANH SÁCH BÊN TRÁI + CHI TIẾT BÊN PHẢI */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* CỘT TRÁI: BẢNG DANH SÁCH BÁC SĨ */}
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
                        className="smart-doctor-table"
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
                            selectedDoctor?.id === record.id
                                ? 'smart-doctor-row smart-doctor-row-selected'
                                : 'smart-doctor-row'
                        }
                        onRow={(record) => ({
                            onClick: () => setSelectedDoctor(record),
                        })}
                    />
                </div>

                {/* CỘT PHẢI: PANEL CHI TIẾT HỒ SƠ BÁC SĨ */}
                {selectedDoctor && (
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
                                Chi tiết Hồ sơ Bác sĩ
                            </span>
                            <Button
                                type="text"
                                shape="circle"
                                size="small"
                                icon={<CloseOutlined style={{ fontSize: '12px', color: '#64748b' }} />}
                                onClick={() => setSelectedDoctor(null)}
                            />
                        </div>

                        {/* Avatar & Tên bác sĩ */}
                        <div style={{ textAlign: 'center', padding: '8px 0 18px 0' }}>
                            <Avatar
                                size={68}
                                style={{
                                    backgroundColor: '#ecfdf5',
                                    color: '#2f855a',
                                    border: '2px solid #42a874',
                                    fontSize: '26px',
                                    fontWeight: 700,
                                    marginBottom: '12px',
                                }}
                            >
                                {getNameInitial(selectedDoctor.fullName)}
                            </Avatar>

                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                                BS. {selectedDoctor.fullName}
                            </div>

                            <div style={{ margin: '8px 0' }}>
                                {selectedDoctor.isActive ? (
                                    <Tag
                                        style={{
                                            backgroundColor: '#ecfdf5',
                                            color: '#059669',
                                            border: 'none',
                                            borderRadius: '12px',
                                            fontWeight: 600,
                                            padding: '2px 12px',
                                        }}
                                    >
                                        Đang công tác
                                    </Tag>
                                ) : (
                                    <Tag
                                        style={{
                                            backgroundColor: '#fef2f2',
                                            color: '#dc2626',
                                            border: 'none',
                                            borderRadius: '12px',
                                            fontWeight: 600,
                                            padding: '2px 12px',
                                        }}
                                    >
                                        Đã nghỉ
                                    </Tag>
                                )}
                            </div>

                            <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>
                                ID: #BS_{String(selectedDoctor.id).padStart(3, '0')}
                            </div>
                        </div>

                        {/* Thông tin chuyên môn chi tiết */}
                        <div style={{ borderTop: '1px solid #f1f5f9' }}>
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
                                    <SolutionOutlined /> Chuyên khoa
                                </span>
                                <Tag
                                    style={{
                                        margin: 0,
                                        backgroundColor: '#eff6ff',
                                        color: '#2563eb',
                                        border: 'none',
                                        borderRadius: '10px',
                                        fontWeight: 600,
                                    }}
                                >
                                    {selectedDoctor.specialty}
                                </Tag>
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
                                    <ClockCircleOutlined /> Kinh nghiệm
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedDoctor.experienceYears} năm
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
                                    <DollarOutlined /> Phí khám
                                </span>
                                <span style={{ fontWeight: 700, color: '#d97706' }}>
                                    {(selectedDoctor.consultationFee || 0).toLocaleString()} VNĐ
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
                                    <CheckCircleOutlined /> Trạng thái
                                </span>
                                <span
                                    style={{
                                        fontWeight: 600,
                                        color: selectedDoctor.isActive ? '#059669' : '#dc2626',
                                    }}
                                >
                                    {selectedDoctor.isActive ? 'Đang công tác' : 'Đã nghỉ'}
                                </span>
                            </div>
                        </div>

                        {/* Nút Chỉnh sửa & Xóa hồ sơ (Chỉ Admin) */}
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
                                    onClick={() => openEditModal(selectedDoctor)}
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
                                    title="Xóa hồ sơ Bác sĩ"
                                    description="Bạn có chắc chắn muốn xóa bác sĩ này?"
                                    onConfirm={() => handleDelete(selectedDoctor.id)}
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
                                        Xóa hồ sơ
                                    </Button>
                                </Popconfirm>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* MODAL TẠO MỚI BÁC SĨ (ALL IN ONE) */}
            <Modal
                title="Thêm Bác Sĩ Mới (Tạo Tài Khoản & Hồ Sơ)"
                open={isCreateModalOpen}
                onCancel={() => setIsCreateModalOpen(false)}
                footer={null}
                width={600}
            >
                <Form form={createForm} layout="vertical" onFinish={handleCreate}>
                    <h4
                        style={{
                            color: '#2f855a',
                            borderBottom: '1px solid #f1f5f9',
                            paddingBottom: 8,
                            marginBottom: 14,
                        }}
                    >
                        1. Thông tin Tài Khoản Đăng Nhập
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true }]}>
                            <Input placeholder="VD: doctor_nam" />
                        </Form.Item>
                        <Form.Item name="password" label="Mật khẩu" rules={[{ required: true }]}>
                            <Input.Password placeholder="Nhập mật khẩu" />
                        </Form.Item>
                    </div>
                    <Form.Item name="fullName" label="Họ Tên Bác Sĩ" rules={[{ required: true }]}>
                        <Input placeholder="VD: Nguyễn Văn Nam" />
                    </Form.Item>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <Form.Item name="email" label="Email (Không bắt buộc)">
                            <Input type="email" placeholder="nam@clinic.com" />
                        </Form.Item>
                        <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true }]}>
                            <Input placeholder="09xxxx" />
                        </Form.Item>
                    </div>

                    <h4
                        style={{
                            color: '#2f855a',
                            borderBottom: '1px solid #f1f5f9',
                            paddingBottom: 8,
                            marginTop: 8,
                            marginBottom: 14,
                        }}
                    >
                        2. Thông tin Chuyên Môn
                    </h4>
                    <Form.Item name="specialty" label="Chuyên khoa" rules={[{ required: true }]}>
                        <Select
                            showSearch
                            placeholder="Chọn hoặc gõ tìm chuyên khoa"
                            options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
                        />
                    </Form.Item>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <Form.Item
                            name="experienceYears"
                            label="Kinh nghiệm (Năm)"
                            rules={[{ required: true }]}
                        >
                            <InputNumber style={{ width: '100%' }} min={0} />
                        </Form.Item>
                        <Form.Item
                            name="consultationFee"
                            label="Phí khám (VNĐ)"
                            rules={[{ required: true }]}
                        >
                            <InputNumber
                                style={{ width: '100%' }}
                                min={0}
                                step={50000}
                                formatter={(value) =>
                                    `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
                                }
                            />
                        </Form.Item>
                    </div>

                    <Form.Item style={{ marginTop: 12, marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Xác Nhận Tạo Mới
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* MODAL CHỈNH SỬA THÔNG TIN CHUYÊN MÔN */}
            <Modal
                title="Chỉnh Sửa Thông Tin Chuyên Môn"
                open={isEditModalOpen}
                onCancel={() => setIsEditModalOpen(false)}
                footer={null}
            >
                <Form form={editForm} layout="vertical" onFinish={handleUpdate}>
                    <Form.Item name="userId" hidden>
                        <Input />
                    </Form.Item>

                    <Form.Item name="specialty" label="Chuyên khoa" rules={[{ required: true }]}>
                        <Select
                            showSearch
                            options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
                        />
                    </Form.Item>
                    <Form.Item
                        name="experienceYears"
                        label="Số năm kinh nghiệm"
                        rules={[{ required: true }]}
                    >
                        <InputNumber style={{ width: '100%' }} min={0} />
                    </Form.Item>
                    <Form.Item
                        name="consultationFee"
                        label="Phí khám (VNĐ)"
                        rules={[{ required: true }]}
                    >
                        <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            step={50000}
                            formatter={(value) =>
                                `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
                            }
                        />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Lưu Thay Đổi
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Doctors;