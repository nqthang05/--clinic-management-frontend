import React, { useState, useEffect, useContext } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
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
    UserOutlined,
    PhoneOutlined,
    MailOutlined,
    SafetyCertificateOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    const [form] = Form.useForm();
    const [editForm] = Form.useForm();
    const { user } = useContext(AuthContext);

    const isAdmin = user?.role === 'ROLE_ADMIN';

    // Fetch dữ liệu từ Backend
    const fetchUsers = async () => {
        setLoading(true);
        try {
            const data = await axiosClient.get('/users');
            setUsers(data);
        } catch (error) {
            message.error('Lỗi khi tải danh sách người dùng!');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // Lấy chữ cái đầu của tên
    const getNameInitial = (fullName, username) => {
        const source = fullName || username || '?';
        const parts = source.trim().split(/\s+/);
        return parts[parts.length - 1].charAt(0).toUpperCase();
    };

    // Cấu hình hiển thị nhãn vai trò
    const getRoleConfig = (roleName) => {
        switch (roleName) {
            case 'ROLE_ADMIN':
                return { label: 'Quản trị viên', bg: '#fef2f2', color: '#dc2626' };
            case 'ROLE_DOCTOR':
                return { label: 'Bác sĩ', bg: '#eff6ff', color: '#2563eb' };
            case 'ROLE_RECEPTIONIST':
                return { label: 'Lễ tân', bg: '#ecfdf5', color: '#059669' };
            default:
                return { label: roleName || 'Nhân viên', bg: '#f1f5f9', color: '#475569' };
        }
    };

    const renderRoleTag = (roleName) => {
        const cfg = getRoleConfig(roleName);
        return (
            <Tag
                style={{
                    backgroundColor: cfg.bg,
                    color: cfg.color,
                    border: 'none',
                    borderRadius: '12px',
                    padding: '2px 12px',
                    fontWeight: 600,
                }}
            >
                {cfg.label}
            </Tag>
        );
    };

    // Xử lý Form Tạo mới
    const handleCreate = async (values) => {
        try {
            await axiosClient.post('/users', values);
            message.success('Tạo tài khoản thành công!');
            setIsModalOpen(false);
            form.resetFields();
            fetchUsers();
        } catch (error) {
            message.error(error.message || 'Lỗi khi tạo tài khoản!');
        }
    };

    // Mở Form Sửa và Map dữ liệu cũ
    const openEditModal = (record) => {
        setSelectedUser(record);

        const mappedRoleId =
            record.roleName === 'ROLE_ADMIN'
                ? 1
                : record.roleName === 'ROLE_RECEPTIONIST'
                ? 2
                : 3;

        editForm.setFieldsValue({
            username: record.username,
            fullName: record.fullName,
            email: record.email,
            phone: record.phone,
            roleId: mappedRoleId,
        });
        setIsEditModalOpen(true);
    };

    // Xử lý Cập nhật
    const handleUpdate = async (values) => {
        try {
            await axiosClient.put(`/users/${selectedUser.id}`, values);
            message.success('Cập nhật thông tin tài khoản thành công!');
            setIsEditModalOpen(false);

            const roleNameMap = {
                1: 'ROLE_ADMIN',
                2: 'ROLE_RECEPTIONIST',
                3: 'ROLE_DOCTOR',
            };
            setSelectedUser((prev) =>
                prev
                    ? {
                          ...prev,
                          ...values,
                          roleName: roleNameMap[values.roleId] || prev.roleName,
                      }
                    : null
            );

            fetchUsers();
        } catch (error) {
            message.error(error.message || 'Lỗi khi cập nhật tài khoản!');
        }
    };

    // Xử lý Xóa (Soft Delete)
    const handleDelete = async (id) => {
        try {
            await axiosClient.delete(`/users/${id}`);
            message.success('Đã khóa tài khoản thành công!');
            if (selectedUser?.id === id) {
                setSelectedUser(null);
            }
            fetchUsers();
        } catch (error) {
            message.error(error.message || 'Lỗi khi khóa tài khoản!');
        }
    };

    const columns = [
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    NHÂN SỰ
                </span>
            ),
            dataIndex: 'fullName',
            key: 'fullName',
            render: (text, record) => {
                const isSelected = selectedUser?.id === record.id;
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
                            {getNameInitial(text, record.username)}
                        </Avatar>
                        <div>
                            <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '14px' }}>
                                {text}
                            </div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                ID: #NV_{String(record.id).padStart(3, '0')}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    TÀI KHOẢN
                </span>
            ),
            dataIndex: 'username',
            key: 'username',
            render: (username) => (
                <span style={{ fontWeight: 600, color: '#2f855a', fontSize: '13.5px' }}>
                    @{username}
                </span>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    SỐ ĐIỆN THOẠI
                </span>
            ),
            dataIndex: 'phone',
            key: 'phone',
            render: (phone) => (
                <span style={{ color: '#334155', fontSize: '13.5px' }}>
                    {phone || 'Chưa cập nhật'}
                </span>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    EMAIL
                </span>
            ),
            dataIndex: 'email',
            key: 'email',
            render: (email) => (
                <span style={{ color: '#64748b', fontSize: '13.5px' }}>
                    {email || 'Chưa cập nhật'}
                </span>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    VAI TRÒ
                </span>
            ),
            dataIndex: 'roleName',
            key: 'roleName',
            render: (role) => renderRoleTag(role),
        },
    ];

    return (
        <div>
            {/* CSS tùy chỉnh bảng đồng bộ SmartClinic */}
            <style>{`
                .smart-user-table .ant-table-thead > tr > th {
                    background: #ffffff !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                    padding: 12px 16px !important;
                }
                .smart-user-table .ant-table-tbody > tr > td {
                    border-bottom: 1px solid #f8fafc !important;
                    padding: 14px 16px !important;
                }
                .smart-user-row {
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                .smart-user-row:hover > td {
                    background-color: #f8fafc !important;
                }
                .smart-user-row-selected > td {
                    background-color: #ecfdf5 !important;
                }
                .smart-user-row-selected:hover > td {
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
                        Tài khoản nhân sự
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                        Quản lý danh sách tài khoản đăng nhập, thông tin liên hệ và phân quyền hệ thống
                    </p>
                </div>

                {isAdmin && (
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        size="large"
                        onClick={() => setIsModalOpen(true)}
                        style={{
                            borderRadius: '8px',
                            fontWeight: 600,
                            boxShadow: '0 2px 6px rgba(66, 168, 116, 0.25)',
                        }}
                    >
                        Tạo Tài Khoản Mới
                    </Button>
                )}
            </div>

            {/* BỐ CỤC CHÍNH: DANH SÁCH BÊN TRÁI + CHI TIẾT BÊN PHẢI */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* CỘT TRÁI: BẢNG DANH SÁCH TÀI KHOẢN */}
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
                        className="smart-user-table"
                        dataSource={users}
                        columns={columns}
                        rowKey="id"
                        bordered={false}
                        loading={loading}
                        pagination={{
                            pageSize: 7,
                            style: { padding: '0 16px' },
                        }}
                        rowClassName={(record) =>
                            selectedUser?.id === record.id
                                ? 'smart-user-row smart-user-row-selected'
                                : 'smart-user-row'
                        }
                        onRow={(record) => ({
                            onClick: () => setSelectedUser(record),
                        })}
                    />
                </div>

                {/* CỘT PHẢI: PANEL CHI TIẾT TÀI KHOẢN (MỞ KHI BẤM VÀO HÀNG) */}
                {selectedUser && (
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
                                Chi tiết Tài khoản
                            </span>
                            <Button
                                type="text"
                                shape="circle"
                                size="small"
                                icon={<CloseOutlined style={{ fontSize: '12px', color: '#64748b' }} />}
                                onClick={() => setSelectedUser(null)}
                            />
                        </div>

                        {/* Avatar & Tên nhân sự */}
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
                                {getNameInitial(selectedUser.fullName, selectedUser.username)}
                            </Avatar>

                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                                {selectedUser.fullName}
                            </div>

                            <div style={{ margin: '8px 0' }}>
                                {renderRoleTag(selectedUser.roleName)}
                            </div>

                            <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>
                                ID: #NV_{String(selectedUser.id).padStart(3, '0')}
                            </div>
                        </div>

                        {/* Thông tin chi tiết từng dòng */}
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
                                    <UserOutlined /> Tên đăng nhập
                                </span>
                                <span style={{ fontWeight: 600, color: '#2f855a' }}>
                                    {selectedUser.username}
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
                                    <PhoneOutlined /> Điện thoại
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedUser.phone || 'Chưa cập nhật'}
                                </span>
                            </div>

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
                                    <MailOutlined /> Email
                                </span>
                                <span
                                    style={{
                                        fontWeight: 600,
                                        color: '#1e293b',
                                        textAlign: 'right',
                                        wordBreak: 'break-all',
                                    }}
                                >
                                    {selectedUser.email || 'Chưa cập nhật'}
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
                                    <SafetyCertificateOutlined /> Mã quyền
                                </span>
                                <span style={{ fontWeight: 600, color: '#475569', fontSize: '12.5px' }}>
                                    {selectedUser.roleName}
                                </span>
                            </div>
                        </div>

                        {/* Nút Chỉnh sửa & Khóa tài khoản ở đáy panel */}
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
                                    onClick={() => openEditModal(selectedUser)}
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
                                    title="Khóa / Xóa tài khoản"
                                    description="Bạn có chắc chắn muốn khóa/xóa tài khoản này?"
                                    onConfirm={() => handleDelete(selectedUser.id)}
                                    okText="Đồng ý"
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
                                        Khóa TK
                                    </Button>
                                </Popconfirm>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Modal Thêm Mới */}
            <Modal
                title="Tạo Tài Khoản Mới"
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleCreate}>
                    <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true }]}>
                        <Input placeholder="Nhập tên đăng nhập" />
                    </Form.Item>
                    <Form.Item name="password" label="Mật khẩu" rules={[{ required: true }]}>
                        <Input.Password placeholder="Nhập mật khẩu" />
                    </Form.Item>
                    <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true }]}>
                        <Input placeholder="Nhập họ và tên nhân sự" />
                    </Form.Item>
                    <Form.Item name="phone" label="Số điện thoại">
                        <Input placeholder="Nhập số điện thoại" />
                    </Form.Item>
                    <Form.Item name="email" label="Email">
                        <Input type="email" placeholder="Nhập địa chỉ email" />
                    </Form.Item>
                    <Form.Item
                        name="roleId"
                        label="Phân quyền"
                        rules={[{ required: true, message: 'Vui lòng chọn quyền' }]}
                    >
                        <Select placeholder="Chọn một quyền">
                            <Select.Option value={1}>Admin</Select.Option>
                            <Select.Option value={2}>Lễ Tân</Select.Option>
                            <Select.Option value={3}>Bác Sĩ</Select.Option>
                        </Select>
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Xác Nhận Tạo
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Modal Sửa */}
            <Modal
                title="Chỉnh Sửa Tài Khoản"
                open={isEditModalOpen}
                onCancel={() => setIsEditModalOpen(false)}
                footer={null}
            >
                <Form form={editForm} layout="vertical" onFinish={handleUpdate}>
                    <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true }]}>
                        <Input disabled />
                    </Form.Item>
                    <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="phone" label="Số điện thoại">
                        <Input />
                    </Form.Item>
                    <Form.Item name="email" label="Email">
                        <Input type="email" />
                    </Form.Item>
                    <Form.Item name="roleId" label="Phân quyền" rules={[{ required: true }]}>
                        <Select placeholder="Chọn một quyền">
                            <Select.Option value={1}>Admin</Select.Option>
                            <Select.Option value={2}>Lễ Tân</Select.Option>
                            <Select.Option value={3}>Bác Sĩ</Select.Option>
                        </Select>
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

export default Users;