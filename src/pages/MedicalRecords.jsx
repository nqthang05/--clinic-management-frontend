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
} from 'antd';
import {
    PlusOutlined,
    EyeOutlined,
    CloseOutlined,
    FileTextOutlined,
    UserOutlined,
    SolutionOutlined,
    CalendarOutlined,
    FormOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

const MedicalRecords = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 7, total: 0 });
    const { user } = useContext(AuthContext);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [form] = Form.useForm();

    const canWriteRecord = user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_DOCTOR';

    const fetchData = async (page = 1, size = 7) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/medical-records/page?page=${page}&size=${size}`);
            setData(res.data);
            setPagination({
                current: res.currentPage,
                pageSize: res.pageSize,
                total: res.totalElements,
            });
        } catch (error) {
            message.error('Lỗi tải bệnh án');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Load danh sách Lịch Hẹn đổ vào Select Box khi mở Modal Tạo Bệnh Án
    const loadAppointments = async () => {
        try {
            const res = await axiosClient.get('/appointments/page?page=1&size=100');
            setAppointments(
                res.data.map((app) => ({
                    value: app.id,
                    label: `Lịch #${app.id} - ${app.patientName} (Ngày: ${app.appointmentDate})`,
                }))
            );
        } catch (error) {}
    };

    const handleCreate = async (values) => {
        try {
            await axiosClient.post('/medical-records', values);
            message.success('Lưu bệnh án thành công!');
            setIsCreateModalOpen(false);
            form.resetFields();
            fetchData(1, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi lưu bệnh án');
        }
    };

    // Lấy chữ cái đầu của tên bệnh nhân
    const getNameInitial = (fullName) => {
        if (!fullName) return '?';
        const parts = fullName.trim().split(/\s+/);
        return parts[parts.length - 1].charAt(0).toUpperCase();
    };

    const columns = [
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    MÃ BỆNH ÁN
                </span>
            ),
            dataIndex: 'id',
            key: 'id',
            width: 170,
            render: (id, record) => {
                const isSelected = selectedRecord?.id === id;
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
                            <FileTextOutlined />
                        </div>
                        <div>
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '14px' }}>
                                #BA_{String(id).padStart(3, '0')}
                            </div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                Lịch hẹn #{record.appointmentId}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    BỆNH NHÂN
                </span>
            ),
            dataIndex: 'patientName',
            key: 'patientName',
            render: (patientName, record) => {
                const isSelected = selectedRecord?.id === record.id;
                return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Avatar
                            size={32}
                            style={{
                                backgroundColor: isSelected ? '#42a874' : '#f1f5f9',
                                color: isSelected ? '#ffffff' : '#475569',
                                fontWeight: 600,
                                fontSize: '13px',
                                flexShrink: 0,
                            }}
                        >
                            {getNameInitial(patientName)}
                        </Avatar>
                        <span style={{ fontWeight: 600, color: '#1e293b', fontSize: '13.5px' }}>
                            {patientName}
                        </span>
                    </div>
                );
            },
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    BÁC SĨ KHÁM
                </span>
            ),
            dataIndex: 'doctorName',
            key: 'doctorName',
            render: (doctorName) => (
                <span style={{ color: '#2f855a', fontWeight: 500, fontSize: '13.5px' }}>
                    BS. {doctorName}
                </span>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    CHẨN ĐOÁN
                </span>
            ),
            dataIndex: 'diagnosis',
            key: 'diagnosis',
            render: (diagnosis) => (
                <span
                    style={{
                        color: '#475569',
                        fontSize: '13.5px',
                        display: 'inline-block',
                        maxWidth: '260px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {diagnosis}
                </span>
            ),
        },
        {
            title: '',
            key: 'action',
            width: 100,
            align: 'right',
            render: (_, record) => {
                const isSelected = selectedRecord?.id === record.id;
                return (
                    <Button
                        type="text"
                        size="small"
                        icon={<EyeOutlined />}
                        style={{
                            color: isSelected ? '#2f855a' : '#42a874',
                            fontWeight: 500,
                        }}
                    >
                        Chi tiết
                    </Button>
                );
            },
        },
    ];

    return (
        <div>
            {/* CSS tùy chỉnh bảng đồng bộ SmartClinic */}
            <style>{`
                .smart-record-table .ant-table-thead > tr > th {
                    background: #ffffff !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                    padding: 12px 16px !important;
                }
                .smart-record-table .ant-table-tbody > tr > td {
                    border-bottom: 1px solid #f8fafc !important;
                    padding: 14px 16px !important;
                }
                .smart-record-row {
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                .smart-record-row:hover > td {
                    background-color: #f8fafc !important;
                }
                .smart-record-row-selected > td {
                    background-color: #ecfdf5 !important;
                }
                .smart-record-row-selected:hover > td {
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
                        Hồ sơ Bệnh án
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                        Lưu trữ kết quả khám lâm sàng, chẩn đoán bệnh lý và ghi chú điều trị
                    </p>
                </div>

                {canWriteRecord && (
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        size="large"
                        onClick={() => {
                            loadAppointments();
                            setIsCreateModalOpen(true);
                        }}
                        style={{
                            borderRadius: '8px',
                            fontWeight: 600,
                            boxShadow: '0 2px 6px rgba(66, 168, 116, 0.25)',
                        }}
                    >
                        Viết Bệnh Án
                    </Button>
                )}
            </div>

            {/* BỐ CỤC CHÍNH: DANH SÁCH BÊN TRÁI + CHI TIẾT BÊN PHẢI */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* CỘT TRÁI: BẢNG DANH SÁCH BỆNH ÁN */}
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
                        className="smart-record-table"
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
                            selectedRecord?.id === record.id
                                ? 'smart-record-row smart-record-row-selected'
                                : 'smart-record-row'
                        }
                        onRow={(record) => ({
                            onClick: () => setSelectedRecord(record),
                        })}
                    />
                </div>

                {/* CỘT PHẢI: PANEL CHI TIẾT BỆNH ÁN (MỞ KHI BẤM VÀO HÀNG) */}
                {selectedRecord && (
                    <div
                        style={{
                            width: '360px',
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
                                Chi tiết Bệnh án
                            </span>
                            <Button
                                type="text"
                                shape="circle"
                                size="small"
                                icon={<CloseOutlined style={{ fontSize: '12px', color: '#64748b' }} />}
                                onClick={() => setSelectedRecord(null)}
                            />
                        </div>

                        {/* Phần đầu nổi bật */}
                        <div style={{ textAlign: 'center', padding: '4px 0 18px 0' }}>
                            <div
                                style={{
                                    width: '62px',
                                    height: '62px',
                                    borderRadius: '50%',
                                    backgroundColor: '#ecfdf5',
                                    color: '#2f855a',
                                    border: '2px solid #42a874',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '25px',
                                    marginBottom: '10px',
                                }}
                            >
                                <FileTextOutlined />
                            </div>

                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                                Bệnh án #BA_{String(selectedRecord.id).padStart(3, '0')}
                            </div>

                            <div style={{ marginTop: '6px' }}>
                                <Tag
                                    style={{
                                        backgroundColor: '#eff6ff',
                                        color: '#2563eb',
                                        border: 'none',
                                        borderRadius: '12px',
                                        fontWeight: 600,
                                        padding: '2px 12px',
                                    }}
                                >
                                    Mã Lịch Hẹn: #{selectedRecord.appointmentId}
                                </Tag>
                            </div>
                        </div>

                        {/* Thông tin hành chính */}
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
                                    <UserOutlined /> Bệnh nhân
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedRecord.patientName}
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
                                    <SolutionOutlined /> Bác sĩ khám
                                </span>
                                <span style={{ fontWeight: 600, color: '#2f855a' }}>
                                    BS. {selectedRecord.doctorName}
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
                                    <CalendarOutlined /> Mã lịch hẹn
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    #{selectedRecord.appointmentId}
                                </span>
                            </div>
                        </div>

                        {/* Chẩn đoán bệnh */}
                        <div style={{ paddingTop: '14px', marginBottom: '14px' }}>
                            <div
                                style={{
                                    color: '#2f855a',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    marginBottom: '8px',
                                }}
                            >
                                <FileTextOutlined /> CHẨN ĐOÁN BỆNH
                            </div>
                            <div
                                style={{
                                    backgroundColor: '#f0fdf4',
                                    border: '1px solid #dcfce7',
                                    borderRadius: '8px',
                                    padding: '10px 12px',
                                    color: '#1e293b',
                                    fontSize: '13.5px',
                                    fontWeight: 500,
                                    lineHeight: '1.5',
                                }}
                            >
                                {selectedRecord.diagnosis}
                            </div>
                        </div>

                        {/* Ghi chú thêm */}
                        <div>
                            <div
                                style={{
                                    color: '#64748b',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    marginBottom: '8px',
                                }}
                            >
                                <FormOutlined /> GHI CHÚ THÊM
                            </div>
                            <div
                                style={{
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #f1f5f9',
                                    borderRadius: '8px',
                                    padding: '10px 12px',
                                    color: '#475569',
                                    fontSize: '13px',
                                    lineHeight: '1.5',
                                }}
                            >
                                {selectedRecord.notes || 'Không có ghi chú thêm'}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Viết Bệnh Án Mới */}
            <Modal
                title="Viết Bệnh Án Mới"
                open={isCreateModalOpen}
                onCancel={() => setIsCreateModalOpen(false)}
                footer={null}
            >
                <Form form={form} layout="vertical" onFinish={handleCreate}>
                    <Form.Item
                        name="appointmentId"
                        label="Chọn Lịch Hẹn"
                        rules={[{ required: true }]}
                    >
                        <Select
                            showSearch
                            placeholder="Tìm theo mã lịch hẹn hoặc tên bệnh nhân..."
                            filterOption={(input, option) =>
                                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                            }
                            options={appointments}
                        />
                    </Form.Item>
                    <Form.Item
                        name="diagnosis"
                        label="Chẩn đoán bệnh"
                        rules={[{ required: true }]}
                    >
                        <Input.TextArea rows={3} placeholder="Nhập kết quả chẩn đoán..." />
                    </Form.Item>
                    <Form.Item name="notes" label="Ghi chú thêm">
                        <Input.TextArea rows={2} placeholder="Nhập ghi chú điều trị (nếu có)..." />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Lưu Bệnh Án
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default MedicalRecords;