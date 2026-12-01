import React, { useState, useEffect, useContext, useRef } from 'react';
import {
    Button,
    Modal,
    Form,
    Input,
    DatePicker,
    TimePicker,
    Select,
    message,
    Avatar,
    Spin,
    Pagination,
    Empty,
    Tooltip,
} from 'antd';
import {
    PlusOutlined,
    EditOutlined,
    EyeOutlined,
    ClockCircleOutlined,
    CalendarOutlined,
    UserOutlined,
    SolutionOutlined,
    FileTextOutlined,
    CloseOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';
import dayjs from 'dayjs';

const Appointments = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 5, total: 0 });
    const { user } = useContext(AuthContext);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);

    // State lưu trạng thái hiện tại của lịch hẹn để kiểm tra logic chuyển đổi (State Machine)
    const [currentEditStatus, setCurrentEditStatus] = useState(null);

    const [createForm] = Form.useForm();
    const [editForm] = Form.useForm();

    // States cho ô tìm kiếm động trong Modal
    const [patientOptions, setPatientOptions] = useState([]);
    const [doctorOptions, setDoctorOptions] = useState([]);
    const [fetchingPatients, setFetchingPatients] = useState(false);
    const [fetchingDoctors, setFetchingDoctors] = useState(false);
    const debounceTimeout = useRef(null);

    const fetchData = async (page = 1, size = 5) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/appointments/page?page=${page}&size=${size}`);
            setData(res.data);
            setPagination({
                current: res.currentPage,
                pageSize: res.pageSize,
                total: res.totalElements,
            });
        } catch (error) {
            message.error('Lỗi khi tải lịch hẹn');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const searchPatient = (keyword) => {
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        if (!keyword) {
            setPatientOptions([]);
            return;
        }
        debounceTimeout.current = setTimeout(async () => {
            setFetchingPatients(true);
            try {
                const res = await axiosClient.get(`/patients/search?keyword=${keyword}`);
                setPatientOptions(
                    res.map((p) => ({
                        value: p.id,
                        label: `${p.fullName} - ${p.phone} (ID: ${p.id})`,
                    }))
                );
            } catch (e) {
                console.error(e);
            }
            setFetchingPatients(false);
        }, 500);
    };

    const searchDoctor = (keyword) => {
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        if (!keyword) {
            setDoctorOptions([]);
            return;
        }
        debounceTimeout.current = setTimeout(async () => {
            setFetchingDoctors(true);
            try {
                const res = await axiosClient.get(`/doctors/search?keyword=${keyword}`);
                setDoctorOptions(
                    res.map((d) => ({
                        value: d.id,
                        label: `BS. ${d.fullName} - ${d.specialty} (ID: ${d.id})`,
                    }))
                );
            } catch (e) {
                console.error(e);
            }
            setFetchingDoctors(false);
        }, 500);
    };

    const handleCreate = async (values) => {
        try {
            const payload = {
                ...values,
                appointmentDate: values.appointmentDate.format('YYYY-MM-DD'),
                appointmentTime: values.appointmentTime.format('HH:mm:ss'),
            };
            await axiosClient.post('/appointments', payload);
            message.success('Đặt lịch thành công!');
            setIsCreateModalOpen(false);
            createForm.resetFields();
            fetchData(1, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi đặt lịch!');
        }
    };

    // Mở Modal Sửa trạng thái & thông tin lịch hẹn
    const openEditModal = (record) => {
        setSelectedAppointment(record);
        setCurrentEditStatus(record.status);

        setPatientOptions([
            { value: record.patientId, label: `${record.patientName} (ID: ${record.patientId})` },
        ]);
        setDoctorOptions([
            { value: record.doctorId, label: `${record.doctorName} (ID: ${record.doctorId})` },
        ]);

        editForm.setFieldsValue({
            patientId: record.patientId,
            doctorId: record.doctorId,
            appointmentDate: dayjs(record.appointmentDate),
            appointmentTime: dayjs(record.appointmentTime, 'HH:mm:ss'),
            status: record.status,
            reason: record.reason,
        });
        setIsEditModalOpen(true);
    };

    // Kiểm tra tính hợp lệ của việc chuyển đổi trạng thái
    const isStatusDisabled = (targetStatus) => {
        if (currentEditStatus === 'CANCELLED' || currentEditStatus === 'COMPLETED') return true;
        if (currentEditStatus === 'PENDING' && targetStatus === 'COMPLETED') return true;
        if (currentEditStatus === 'CONFIRMED' && targetStatus === 'PENDING') return true;
        return false;
    };

    const handleUpdate = async (values) => {
        try {
            const payload = {
                ...values,
                appointmentDate: values.appointmentDate.format('YYYY-MM-DD'),
                appointmentTime: values.appointmentTime.format('HH:mm:ss'),
            };
            const updatedRes = await axiosClient.put(
                `/appointments/${selectedAppointment.id}`,
                payload
            );
            message.success('Cập nhật lịch hẹn thành công!');
            setIsEditModalOpen(false);

            // Cập nhật lại panel chi tiết bên phải ngay lập tức
            setSelectedAppointment((prev) =>
                prev
                    ? {
                          ...prev,
                          ...(updatedRes && updatedRes.id ? updatedRes : payload),
                      }
                    : null
            );

            fetchData(pagination.current, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi cập nhật lịch hẹn!');
        }
    };

    // Chặn chọn ngày trong quá khứ
    const disabledPastDate = (current) => {
        return current && current < dayjs().startOf('day');
    };

    // Lấy chữ cái đầu tên bệnh nhân
    const getNameInitial = (fullName) => {
        if (!fullName) return '?';
        const parts = fullName.trim().split(/\s+/);
        return parts[parts.length - 1].charAt(0).toUpperCase();
    };

    // Cấu hình màu & nhãn trạng thái giống SmartClinic
    const getStatusConfig = (status) => {
        switch (status) {
            case 'PENDING':
                return {
                    label: 'Chờ xác nhận',
                    bg: '#eff6ff',
                    color: '#2563eb',
                    dot: '#3b82f6',
                };
            case 'CONFIRMED':
                return {
                    label: 'Đã xác nhận',
                    bg: '#fffbeb',
                    color: '#d97706',
                    dot: '#f59e0b',
                };
            case 'COMPLETED':
                return {
                    label: 'Hoàn thành',
                    bg: '#ecfdf5',
                    color: '#059669',
                    dot: '#10b981',
                };
            case 'CANCELLED':
                return {
                    label: 'Đã hủy',
                    bg: '#fef2f2',
                    color: '#dc2626',
                    dot: '#ef4444',
                };
            default:
                return {
                    label: status,
                    bg: '#f1f5f9',
                    color: '#475569',
                    dot: '#64748b',
                };
        }
    };

    const renderStatusBadge = (status) => {
        const cfg = getStatusConfig(status);
        return (
            <span
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    backgroundColor: cfg.bg,
                    color: cfg.color,
                    fontSize: '12.5px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                }}
            >
                <span
                    style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: cfg.dot,
                    }}
                />
                {cfg.label}
            </span>
        );
    };

    return (
        <div>
            {/* CSS hiệu ứng hover và chọn thẻ lịch hẹn */}
            <style>{`
                .smart-appointment-card {
                    background: #ffffff;
                    border: 1px solid #eef2f6;
                    border-radius: 12px;
                    padding: 16px 20px;
                    margin-bottom: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 16px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.02);
                }
                .smart-appointment-card:hover {
                    border-color: #cbd5e1;
                    background-color: #fafcfb;
                    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
                }
                .smart-appointment-card-selected {
                    background-color: #ecfdf5 !important;
                    border-color: #6ee7b7 !important;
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
                        Điều phối Lịch hẹn Khám
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                        Theo dõi tiến độ tiếp đón, duyệt nhanh trạng thái ca khám và phân bổ lịch trình bác sĩ
                    </p>
                </div>

                {(user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_RECEPTIONIST') && (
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
                        Đặt lịch hẹn mới
                    </Button>
                )}
            </div>

            {/* BỐ CỤC CHÍNH: DANH SÁCH THẺ BÊN TRÁI + PANEL CHI TIẾT BÊN PHẢI */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* CỘT TRÁI: DANH SÁCH LỊCH HẸN */}
                <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Thanh tiêu đề nhỏ phía trên danh sách */}
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '14px',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontWeight: 600,
                                fontSize: '14.5px',
                                color: '#1e293b',
                            }}
                        >
                            <ClockCircleOutlined style={{ color: '#42a874', fontSize: '16px' }} />
                            <span>Danh sách lịch hẹn khám</span>
                        </div>

                        <span
                            style={{
                                fontSize: '12px',
                                fontWeight: 500,
                                color: '#64748b',
                                backgroundColor: '#f1f5f9',
                                padding: '3px 10px',
                                borderRadius: '12px',
                            }}
                        >
                            Hiển thị {data.length} / {pagination.total} ca khám
                        </span>
                    </div>

                    {/* Danh sách thẻ lịch hẹn */}
                    <Spin spinning={loading}>
                        {data.length === 0 && !loading ? (
                            <div
                                style={{
                                    padding: '48px 0',
                                    border: '1px solid #eef2f6',
                                    borderRadius: '12px',
                                    backgroundColor: '#ffffff',
                                }}
                            >
                                <Empty description="Chưa có lịch hẹn nào" />
                            </div>
                        ) : (
                            data.map((record) => {
                                const isSelected = selectedAppointment?.id === record.id;
                                const formattedTime = record.appointmentTime
                                    ? record.appointmentTime.slice(0, 5)
                                    : '--:--';
                                const formattedDate = record.appointmentDate
                                    ? dayjs(record.appointmentDate).format('DD/MM/YYYY')
                                    : '';

                                return (
                                    <div
                                        key={record.id}
                                        className={`smart-appointment-card ${
                                            isSelected ? 'smart-appointment-card-selected' : ''
                                        }`}
                                        onClick={() => setSelectedAppointment(record)}
                                    >
                                        {/* KHỐI TRÁI: GIỜ & NGÀY KHÁM */}
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '16px',
                                                minWidth: 0,
                                                flex: 1,
                                            }}
                                        >
                                            <div style={{ minWidth: '78px', flexShrink: 0 }}>
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '5px',
                                                        fontSize: '15px',
                                                        fontWeight: 700,
                                                        color: '#0f172a',
                                                    }}
                                                >
                                                    <ClockCircleOutlined
                                                        style={{ color: '#42a874', fontSize: '13px' }}
                                                    />
                                                    <span>{formattedTime}</span>
                                                </div>
                                                <div
                                                    style={{
                                                        fontSize: '12px',
                                                        color: '#94a3b8',
                                                        marginTop: '3px',
                                                    }}
                                                >
                                                    {formattedDate}
                                                </div>
                                            </div>

                                            {/* Vách ngăn dọc */}
                                            <div
                                                style={{
                                                    width: '1px',
                                                    height: '40px',
                                                    backgroundColor: '#e2e8f0',
                                                    flexShrink: 0,
                                                }}
                                            />

                                            {/* KHỐI GIỮA: BỆNH NHÂN, MÃ LỊCH, BÁC SĨ & LÝ DO */}
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'flex-start',
                                                    gap: '12px',
                                                    minWidth: 0,
                                                    flex: 1,
                                                }}
                                            >
                                                <Avatar
                                                    size={36}
                                                    style={{
                                                        backgroundColor: isSelected
                                                            ? '#42a874'
                                                            : '#f1f5f9',
                                                        color: isSelected ? '#ffffff' : '#475569',
                                                        fontWeight: 600,
                                                        flexShrink: 0,
                                                        marginTop: '2px',
                                                    }}
                                                >
                                                    {getNameInitial(record.patientName)}
                                                </Avatar>

                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                    <div
                                                        style={{
                                                            fontSize: '15px',
                                                            fontWeight: 700,
                                                            color: '#0f172a',
                                                            lineHeight: '1.3',
                                                        }}
                                                    >
                                                        {record.patientName}
                                                    </div>

                                                    <div
                                                        style={{
                                                            fontSize: '12px',
                                                            color: '#94a3b8',
                                                            marginTop: '2px',
                                                        }}
                                                    >
                                                        Mã lịch: #{record.id}
                                                    </div>

                                                    <div
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '14px',
                                                            marginTop: '6px',
                                                            flexWrap: 'wrap',
                                                        }}
                                                    >
                                                        <span
                                                            style={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                gap: '5px',
                                                                fontSize: '12.5px',
                                                                color: '#2f855a',
                                                                fontWeight: 500,
                                                            }}
                                                        >
                                                            <SolutionOutlined />
                                                            BS. {record.doctorName}
                                                        </span>

                                                        {record.reason && (
                                                            <span
                                                                style={{
                                                                    display: 'inline-flex',
                                                                    alignItems: 'center',
                                                                    gap: '5px',
                                                                    fontSize: '12.5px',
                                                                    color: '#64748b',
                                                                    maxWidth: '280px',
                                                                    overflow: 'hidden',
                                                                    textOverflow: 'ellipsis',
                                                                    whiteSpace: 'nowrap',
                                                                }}
                                                            >
                                                                <FileTextOutlined />
                                                                {record.reason}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* KHỐI PHẢI: TRẠNG THÁI & NÚT THAO TÁC */}
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '10px',
                                                flexShrink: 0,
                                            }}
                                        >
                                            {renderStatusBadge(record.status)}

                                            <Tooltip title="Đổi trạng thái / Sửa">
                                                <Button
                                                    type="text"
                                                    shape="circle"
                                                    icon={
                                                        <EditOutlined
                                                            style={{ color: '#64748b' }}
                                                        />
                                                    }
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openEditModal(record);
                                                    }}
                                                />
                                            </Tooltip>

                                            <Tooltip title="Xem chi tiết">
                                                <Button
                                                    type="text"
                                                    shape="circle"
                                                    icon={
                                                        <EyeOutlined
                                                            style={{
                                                                color: isSelected
                                                                    ? '#42a874'
                                                                    : '#64748b',
                                                            }}
                                                        />
                                                    }
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedAppointment(record);
                                                    }}
                                                />
                                            </Tooltip>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </Spin>

                    {/* Phân trang dưới danh sách */}
                    {pagination.total > 0 && (
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                marginTop: '18px',
                            }}
                        >
                            <Pagination
                                current={pagination.current}
                                pageSize={pagination.pageSize}
                                total={pagination.total}
                                onChange={(page, pageSize) => fetchData(page, pageSize)}
                            />
                        </div>
                    )}
                </div>

                {/* CỘT PHẢI: PANEL CHI TIẾT LỊCH HẸN (MỞ KHI BẤM VÀO CA KHÁM) */}
                {selectedAppointment && (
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
                                Chi tiết Lịch hẹn
                            </span>
                            <Button
                                type="text"
                                shape="circle"
                                size="small"
                                icon={<CloseOutlined style={{ fontSize: '12px', color: '#64748b' }} />}
                                onClick={() => setSelectedAppointment(null)}
                            />
                        </div>

                        {/* Khối nổi bật đầu Panel */}
                        <div style={{ textAlign: 'center', padding: '6px 0 18px 0' }}>
                            <Avatar
                                size={64}
                                style={{
                                    backgroundColor: '#ecfdf5',
                                    color: '#2f855a',
                                    border: '2px solid #42a874',
                                    fontSize: '24px',
                                    fontWeight: 700,
                                    marginBottom: '10px',
                                }}
                            >
                                {getNameInitial(selectedAppointment.patientName)}
                            </Avatar>

                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                                {selectedAppointment.patientName}
                            </div>

                            <div style={{ margin: '8px 0' }}>
                                {renderStatusBadge(selectedAppointment.status)}
                            </div>

                            <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>
                                Mã lịch hẹn: #{selectedAppointment.id}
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
                                    <UserOutlined /> Bệnh nhân
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedAppointment.patientName}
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
                                    <SolutionOutlined /> Bác sĩ phụ trách
                                </span>
                                <span style={{ fontWeight: 600, color: '#2f855a' }}>
                                    BS. {selectedAppointment.doctorName}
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
                                    <CalendarOutlined /> Ngày khám
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedAppointment.appointmentDate
                                        ? dayjs(selectedAppointment.appointmentDate).format(
                                              'DD/MM/YYYY'
                                          )
                                        : 'Chưa cập nhật'}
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
                                    <ClockCircleOutlined /> Giờ khám
                                </span>
                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                    {selectedAppointment.appointmentTime}
                                </span>
                            </div>

                            {/* Lý do khám */}
                            <div style={{ padding: '12px 0', fontSize: '13.5px' }}>
                                <div
                                    style={{
                                        color: '#64748b',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginBottom: '8px',
                                    }}
                                >
                                    <FileTextOutlined /> Lý do khám
                                </div>
                                <div
                                    style={{
                                        backgroundColor: '#f8fafc',
                                        border: '1px solid #f1f5f9',
                                        borderRadius: '8px',
                                        padding: '10px 12px',
                                        color: '#334155',
                                        fontSize: '13px',
                                        lineHeight: '1.5',
                                    }}
                                >
                                    {selectedAppointment.reason || 'Không có ghi chú lý do khám'}
                                </div>
                            </div>
                        </div>

                        {/* Nút Đổi trạng thái / Sửa ở đáy Panel */}
                        <div
                            style={{
                                marginTop: '12px',
                                paddingTop: '14px',
                                borderTop: '1px solid #f1f5f9',
                            }}
                        >
                            <Button
                                type="primary"
                                block
                                icon={<EditOutlined />}
                                onClick={() => openEditModal(selectedAppointment)}
                                style={{
                                    borderRadius: '8px',
                                    height: '38px',
                                    fontWeight: 600,
                                }}
                            >
                                Đổi Trạng Thái / Sửa
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Đặt Lịch */}
            <Modal
                title="Đặt Lịch Khám"
                open={isCreateModalOpen}
                onCancel={() => setIsCreateModalOpen(false)}
                footer={null}
            >
                <Form form={createForm} layout="vertical" onFinish={handleCreate}>
                    <Form.Item name="patientId" label="Bệnh Nhân" rules={[{ required: true }]}>
                        <Select
                            showSearch
                            placeholder="Gõ tên/SĐT bệnh nhân..."
                            filterOption={false}
                            onSearch={searchPatient}
                            notFoundContent={
                                fetchingPatients ? <Spin size="small" /> : 'Không tìm thấy'
                            }
                            options={patientOptions}
                        />
                    </Form.Item>
                    <Form.Item name="doctorId" label="Bác Sĩ" rules={[{ required: true }]}>
                        <Select
                            showSearch
                            placeholder="Gõ tên bác sĩ..."
                            filterOption={false}
                            onSearch={searchDoctor}
                            notFoundContent={
                                fetchingDoctors ? <Spin size="small" /> : 'Không tìm thấy'
                            }
                            options={doctorOptions}
                        />
                    </Form.Item>
                    <Form.Item name="appointmentDate" label="Ngày Hẹn" rules={[{ required: true }]}>
                        <DatePicker
                            format="DD/MM/YYYY"
                            style={{ width: '100%' }}
                            disabledDate={disabledPastDate}
                        />
                    </Form.Item>
                    <Form.Item name="appointmentTime" label="Giờ Hẹn" rules={[{ required: true }]}>
                        <TimePicker format="HH:mm" style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item name="reason" label="Lý do khám">
                        <Input.TextArea rows={3} />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Xác Nhận Đặt Lịch
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Modal Sửa Trạng Thái & Thông Tin Lịch Hẹn */}
            <Modal
                title="Cập Nhật Lịch Hẹn & Trạng Thái"
                open={isEditModalOpen}
                onCancel={() => setIsEditModalOpen(false)}
                footer={null}
            >
                <Form form={editForm} layout="vertical" onFinish={handleUpdate}>
                    <Form.Item name="patientId" label="Bệnh Nhân" rules={[{ required: true }]}>
                        <Select
                            showSearch
                            filterOption={false}
                            onSearch={searchPatient}
                            options={patientOptions}
                        />
                    </Form.Item>
                    <Form.Item name="doctorId" label="Bác Sĩ" rules={[{ required: true }]}>
                        <Select
                            showSearch
                            filterOption={false}
                            onSearch={searchDoctor}
                            options={doctorOptions}
                        />
                    </Form.Item>
                    <Form.Item name="appointmentDate" label="Ngày Hẹn" rules={[{ required: true }]}>
                        <DatePicker
                            format="DD/MM/YYYY"
                            style={{ width: '100%' }}
                            disabledDate={disabledPastDate}
                        />
                    </Form.Item>
                    <Form.Item name="appointmentTime" label="Giờ Hẹn" rules={[{ required: true }]}>
                        <TimePicker format="HH:mm" style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item
                        name="status"
                        label="Trạng Thái Lịch Hẹn"
                        rules={[{ required: true }]}
                    >
                        <Select
                            disabled={
                                currentEditStatus === 'CANCELLED' ||
                                currentEditStatus === 'COMPLETED'
                            }
                        >
                            <Select.Option
                                value="PENDING"
                                disabled={isStatusDisabled('PENDING')}
                            >
                                PENDING (Chờ xác nhận)
                            </Select.Option>
                            <Select.Option
                                value="CONFIRMED"
                                disabled={isStatusDisabled('CONFIRMED')}
                            >
                                CONFIRMED (Đã xác nhận)
                            </Select.Option>
                            <Select.Option
                                value="COMPLETED"
                                disabled={isStatusDisabled('COMPLETED')}
                            >
                                COMPLETED (Đã khám xong)
                            </Select.Option>
                            <Select.Option
                                value="CANCELLED"
                                disabled={isStatusDisabled('CANCELLED')}
                            >
                                CANCELLED (Đã hủy)
                            </Select.Option>
                        </Select>
                    </Form.Item>

                    <Form.Item name="reason" label="Lý do khám">
                        <Input.TextArea rows={3} />
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button
                            type="primary"
                            htmlType="submit"
                            block
                            size="large"
                            disabled={
                                currentEditStatus === 'CANCELLED' ||
                                currentEditStatus === 'COMPLETED'
                            }
                        >
                            Lưu Trạng Thái
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Appointments;