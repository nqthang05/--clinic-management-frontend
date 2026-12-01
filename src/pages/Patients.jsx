import React, { useState, useEffect, useContext } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    Select,
    DatePicker,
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
    PhoneOutlined,
    UserOutlined,
    CalendarOutlined,
    EnvironmentOutlined,
    AlertOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';
import dayjs from 'dayjs';

const Patients = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 7, total: 0 });
    const { user } = useContext(AuthContext);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState(null);

    const [createForm] = Form.useForm();
    const [editForm] = Form.useForm();

    const canManage = user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_RECEPTIONIST';

    const fetchData = async (page = 1, size = 7) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/patients/page?page=${page}&size=${size}`);
            setData(res.data);
            setPagination({
                current: res.currentPage,
                pageSize: res.pageSize,
                total: res.totalElements,
            });
        } catch (error) {
            message.error('Lỗi khi tải danh sách bệnh nhân');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Lấy chữ cái đầu của tên (từ cuối cùng trong họ tên tiếng Việt)
    const getNameInitial = (fullName) => {
        if (!fullName) return '?';
        const parts = fullName.trim().split(/\s+/);
        return parts[parts.length - 1].charAt(0).toUpperCase();
    };

    // Tính tuổi từ ngày sinh
    const calculateAge = (dob) => {
        if (!dob) return null;
        const age = dayjs().diff(dayjs(dob), 'year');
        return age >= 0 ? `${age} tuổi` : null;
    };

    // Hiển thị nhãn giới tính tiếng Việt
    const renderGenderTag = (gender) => {
        if (gender === 'MALE') {
            return (
                <Tag color="blue" style={{ borderRadius: '12px', padding: '1px 10px', border: 'none' }}>
                    Nam
                </Tag>
            );
        }
        if (gender === 'FEMALE') {
            return (
                <Tag color="magenta" style={{ borderRadius: '12px', padding: '1px 10px', border: 'none' }}>
                    Nữ
                </Tag>
            );
        }
        return (
            <Tag style={{ borderRadius: '12px', padding: '1px 10px', border: 'none' }}>
                {gender || 'Khác'}
            </Tag>
        );
    };

    const getGenderText = (gender) => {
        if (gender === 'MALE') return 'Nam';
        if (gender === 'FEMALE') return 'Nữ';
        return 'Khác';
    };

    // Tạo mới
    const handleCreate = async (values) => {
        try {
            const payload = {
                ...values,
                dob: values.dob ? values.dob.format('YYYY-MM-DD') : null,
            };
            await axiosClient.post('/patients', payload);
            message.success('Thêm bệnh nhân thành công!');
            setIsCreateModalOpen(false);
            createForm.resetFields();
            fetchData(1, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi khi thêm bệnh nhân');
        }
    };

    // Mở Modal Sửa
    const openEditModal = (record) => {
        setSelectedPatient(record);
        editForm.setFieldsValue({
            fullName: record.fullName,
            phone: record.phone,
            dob: record.dob ? dayjs(record.dob) : null,
            gender: record.gender,
            address: record.address,
            emergencyContact: record.emergencyContact,
        });
        setIsEditModalOpen(true);
    };

    const handleUpdate = async (values) => {
        try {
            const payload = {
                ...values,
                dob: values.dob ? values.dob.format('YYYY-MM-DD') : null,
            };
            await axiosClient.put(`/patients/${selectedPatient.id}`, payload);
            message.success('Cập nhật thông tin bệnh nhân thành công!');
            setIsEditModalOpen(false);
            // Cập nhật lại panel chi tiết bên phải ngay lập tức
            setSelectedPatient((prev) => (prev ? { ...prev, ...payload } : null));
            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi khi cập nhật!');
        }
    };

    // Xóa
    const handleDelete = async (id) => {
        try {
            await axiosClient.delete(`/patients/${id}`);
            message.success('Đã xóa bệnh nhân!');
            if (selectedPatient?.id === id) {
                setSelectedPatient(null);
            }
            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi khi xóa!');
        }
    };

    // Chặn chọn ngày sinh ở tương lai
    const disabledFutureDate = (current) => {
        return current && current > dayjs().endOf('day');
    };

    const columns = [
        {
            title: <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>BỆNH NHÂN</span>,
            dataIndex: 'fullName',
            key: 'fullName',
            render: (text, record) => {
                const isSelected = selectedPatient?.id === record.id;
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
                            <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '14px' }}>{text}</div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                ID: P-BN_{String(record.id).padStart(3, '0')}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>SỐ ĐIỆN THOẠI</span>,
            dataIndex: 'phone',
            key: 'phone',
            render: (phone) => <span style={{ color: '#334155', fontWeight: 500 }}>{phone}</span>,
        },
        {
            title: <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>NGÀY SINH</span>,
            dataIndex: 'dob',
            key: 'dob',
            render: (dob) => {
                const age = calculateAge(dob);
                return (
                    <div>
                        <div style={{ color: '#334155', fontSize: '13.5px' }}>
                            {dob ? dayjs(dob).format('DD/MM/YYYY') : 'Chưa cập nhật'}
                        </div>
                        {age && <div style={{ fontSize: '12px', color: '#94a3b8' }}>{age}</div>}
                    </div>
                );
            },
        },
        {
            title: <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>GIỚI TÍNH</span>,
            dataIndex: 'gender',
            key: 'gender',
            render: (g) => renderGenderTag(g),
        },
        {
            title: <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>ĐỊA CHỈ</span>,
            dataIndex: 'address',
            key: 'address',
            render: (addr) => (
                <span style={{ color: '#64748b', fontSize: '13.5px' }}>
                    {addr || 'Chưa cập nhật'}
                </span>
            ),
        },
    ];

    return (
        <div>
            {/* CSS tùy chỉnh cho hiệu ứng chọn hàng mượt mà */}
            <style>{`
                .smart-patient-table .ant-table-thead > tr > th {
                    background: #ffffff !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                    padding: 12px 16px !important;
                }
                .smart-patient-table .ant-table-tbody > tr > td {
                    border-bottom: 1px solid #f8fafc !important;
                    padding: 14px 16px !important;
                }
                .smart-patient-row {
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                .smart-patient-row:hover > td {
                    background-color: #f8fafc !important;
                }
                .smart-patient-row-selected > td {
                    background-color: #ecfdf5 !important;
                }
                .smart-patient-row-selected:hover > td {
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
                        Danh bạ Hồ sơ bệnh nhân
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                        Quản lý thông tin hành chính và hồ sơ liên hệ của bệnh nhân
                    </p>
                </div>

                {canManage && (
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
                        Thêm Bệnh nhân
                    </Button>
                )}
            </div>

            {/* BỐ CỤC CHÍNH: DANH SÁCH BÊN TRÁI + CHI TIẾT BÊN PHẢI */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* CỘT TRÁI: BẢNG DANH SÁCH */}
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
                        className="smart-patient-table"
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
                            selectedPatient?.id === record.id
                                ? 'smart-patient-row smart-patient-row-selected'
                                : 'smart-patient-row'
                        }
                        onRow={(record) => ({
                            onClick: () => setSelectedPatient(record),
                        })}
                    />
                </div>

                {/* CỘT PHẢI: PANEL CHI TIẾT BỆNH NHÂN (HIỂN THỊ KHI BẤM CHỌN) */}
                {selectedPatient && (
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
                        {/* Tiêu đề Panel & Nút đóng */}
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '16px',
                            }}
                        >
                            <span style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
                                Chi tiết Bệnh nhân
                            </span>
                            <Button
                                type="text"
                                shape="circle"
                                size="small"
                                icon={<CloseOutlined style={{ fontSize: '12px', color: '#64748b' }} />}
                                onClick={() => setSelectedPatient(null)}
                            />
                        </div>

                        {/* Avatar & Tên bệnh nhân */}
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
                                {getNameInitial(selectedPatient.fullName)}
                            </Avatar>

                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                                {selectedPatient.fullName}
                            </div>

                            <div style={{ margin: '6px 0' }}>
                                <Tag
                                    style={{
                                        backgroundColor: '#ecfdf5',
                                        color: '#2f855a',
                                        border: 'none',
                                        borderRadius: '12px',
                                        fontWeight: 600,
                                        padding: '2px 12px',
                                    }}
                                >
                                    Hồ sơ lưu trữ
                                </Tag>
                            </div>

                            <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>
                                ID: P-BN_{String(selectedPatient.id).padStart(3, '0')}
                                {calculateAge(selectedPatient.dob) && ` • ${calculateAge(selectedPatient.dob)}`}
                            </div>
                        </div>

                        {/* Danh sách thông tin chi tiết */}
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
                                <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <PhoneOutlined /> Điện thoại
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>{selectedPatient.phone}</span>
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
                                <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <UserOutlined /> Giới tính
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {getGenderText(selectedPatient.gender)}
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
                                <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <CalendarOutlined /> Ngày sinh
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedPatient.dob
                                        ? dayjs(selectedPatient.dob).format('DD/MM/YYYY')
                                        : 'Chưa cập nhật'}
                                </span>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'flex-start',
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
                                    <EnvironmentOutlined /> Địa chỉ
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b', textAlign: 'right' }}>
                                    {selectedPatient.address || 'Chưa cập nhật'}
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
                                <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <AlertOutlined /> SĐT khẩn cấp
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedPatient.emergencyContact || 'Không có'}
                                </span>
                            </div>
                        </div>

                        {/* Nút Chỉnh sửa & Xóa hồ sơ ở đáy panel */}
                        {canManage && (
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
                                    onClick={() => openEditModal(selectedPatient)}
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
                                    title="Xóa hồ sơ bệnh nhân"
                                    description="Bạn có chắc chắn muốn xóa bệnh nhân này?"
                                    onConfirm={() => handleDelete(selectedPatient.id)}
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

            {/* Modal Thêm Mới */}
            <Modal
                title="Thêm Bệnh Nhân Mới"
                open={isCreateModalOpen}
                onCancel={() => setIsCreateModalOpen(false)}
                footer={null}
            >
                <Form form={createForm} layout="vertical" onFinish={handleCreate}>
                    <Form.Item name="fullName" label="Họ Tên" rules={[{ required: true }]}>
                        <Input placeholder="Nhập họ và tên bệnh nhân" />
                    </Form.Item>
                    <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true }]}>
                        <Input placeholder="Nhập số điện thoại" />
                    </Form.Item>
                    <Form.Item name="dob" label="Ngày sinh">
                        <DatePicker
                            format="DD/MM/YYYY"
                            style={{ width: '100%' }}
                            disabledDate={disabledFutureDate}
                            placeholder="Chọn ngày sinh"
                        />
                    </Form.Item>
                    <Form.Item name="gender" label="Giới tính">
                        <Select placeholder="Chọn giới tính">
                            <Select.Option value="MALE">Nam</Select.Option>
                            <Select.Option value="FEMALE">Nữ</Select.Option>
                            <Select.Option value="OTHER">Khác</Select.Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="address" label="Địa chỉ">
                        <Input placeholder="Nhập địa chỉ" />
                    </Form.Item>
                    <Form.Item name="emergencyContact" label="SĐT Khẩn cấp">
                        <Input placeholder="Số điện thoại người thân (nếu có)" />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Xác Nhận
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Modal Sửa */}
            <Modal
                title="Chỉnh Sửa Thông Tin Bệnh Nhân"
                open={isEditModalOpen}
                onCancel={() => setIsEditModalOpen(false)}
                footer={null}
            >
                <Form form={editForm} layout="vertical" onFinish={handleUpdate}>
                    <Form.Item name="fullName" label="Họ Tên" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="phone" label="Số điện thoại" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="dob" label="Ngày sinh">
                        <DatePicker
                            format="DD/MM/YYYY"
                            style={{ width: '100%' }}
                            disabledDate={disabledFutureDate}
                        />
                    </Form.Item>
                    <Form.Item name="gender" label="Giới tính">
                        <Select>
                            <Select.Option value="MALE">Nam</Select.Option>
                            <Select.Option value="FEMALE">Nữ</Select.Option>
                            <Select.Option value="OTHER">Khác</Select.Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="address" label="Địa chỉ">
                        <Input />
                    </Form.Item>
                    <Form.Item name="emergencyContact" label="SĐT Khẩn cấp">
                        <Input />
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

export default Patients;