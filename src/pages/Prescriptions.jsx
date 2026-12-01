import React, { useState, useEffect, useContext, useRef } from 'react';
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    Select,
    InputNumber,
    Space,
    message,
    Tag,
    Spin,
} from 'antd';
import {
    PlusOutlined,
    MinusCircleOutlined,
    CloseOutlined,
    MedicineBoxOutlined,
    FileTextOutlined,
    ClockCircleOutlined,
    EyeOutlined,
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import { AuthContext } from '../context/AuthContext';

const Prescriptions = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 7, total: 0 });
    const { user } = useContext(AuthContext);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [form] = Form.useForm();

    const [medicineOptions, setMedicineOptions] = useState([]);

    // --- STATE CHO TÌM KIẾM BỆNH ÁN ĐỘNG ---
    const [recordOptions, setRecordOptions] = useState([]);
    const [fetchingRecords, setFetchingRecords] = useState(false);
    const debounceTimeout = useRef(null);

    const canPrescribe = user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_DOCTOR';

    const fetchData = async (page = 1, size = 7) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/prescriptions/page?page=${page}&size=${size}`);
            setData(res.data);
            setPagination({
                current: res.currentPage,
                pageSize: res.pageSize,
                total: res.totalElements,
            });
        } catch (error) {
            message.error('Lỗi tải đơn thuốc');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Load tất cả thuốc còn hiệu lực vào ô Select
    const loadMedicines = async () => {
        try {
            const res = await axiosClient.get('/medicines/page?page=1&size=500');
            setMedicineOptions(
                res.data.map((m) => ({
                    value: m.id,
                    label: `${m.name} (Tồn: ${m.stockQuantity} ${m.unit})`,
                }))
            );
        } catch (error) {}
    };

    // --- HÀM TÌM KIẾM BỆNH ÁN ĐỘNG ---
    const searchRecord = (keyword) => {
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        if (!keyword) {
            setRecordOptions([]);
            return;
        }

        debounceTimeout.current = setTimeout(async () => {
            setFetchingRecords(true);
            try {
                const res = await axiosClient.get(`/medical-records/search?keyword=${keyword}`);
                const options = res.map((r) => ({
                    value: r.id,
                    label: `Mã BA: ${r.id} - BN: ${r.patientName} (Khám: ${r.doctorName})`,
                }));
                setRecordOptions(options);
            } catch (e) {
                console.error('Lỗi tìm bệnh án', e);
            }
            setFetchingRecords(false);
        }, 500);
    };

    const handleCreate = async (values) => {
        try {
            await axiosClient.post('/prescriptions', values);
            message.success('Kê đơn thuốc thành công!');
            setIsCreateModalOpen(false);
            form.resetFields();
            setRecordOptions([]);
            fetchData(1, pagination.pageSize);
        } catch (error) {
            message.error(error.message || 'Lỗi kê đơn');
        }
    };

    const columns = [
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    MÃ ĐƠN THUỐC
                </span>
            ),
            dataIndex: 'id',
            key: 'id',
            width: 180,
            render: (id) => {
                const isSelected = selectedPrescription?.id === id;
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
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '14px' }}>
                                #DT_{String(id).padStart(3, '0')}
                            </div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>ID: {id}</div>
                        </div>
                    </div>
                );
            },
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    MÃ BỆNH ÁN
                </span>
            ),
            dataIndex: 'medicalRecordId',
            key: 'medicalRecordId',
            width: 150,
            render: (medicalRecordId) => (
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
                    BA #{medicalRecordId}
                </Tag>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    HƯỚNG DẪN CHUNG
                </span>
            ),
            dataIndex: 'instructions',
            key: 'instructions',
            render: (instructions) => (
                <span style={{ color: '#475569', fontSize: '13.5px' }}>
                    {instructions || 'Không có hướng dẫn chung'}
                </span>
            ),
        },
        {
            title: (
                <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.5px' }}>
                    SỐ LƯỢNG THUỐC
                </span>
            ),
            key: 'medicineCount',
            width: 150,
            render: (_, record) => {
                const count = record.details?.length || 0;
                return (
                    <Tag
                        style={{
                            backgroundColor: '#ecfdf5',
                            color: '#059669',
                            border: 'none',
                            borderRadius: '12px',
                            padding: '2px 10px',
                            fontWeight: 500,
                        }}
                    >
                        {count} loại thuốc
                    </Tag>
                );
            },
        },
        {
            title: '',
            key: 'action',
            width: 100,
            align: 'right',
            render: (_, record) => {
                const isSelected = selectedPrescription?.id === record.id;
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
                .smart-prescription-table .ant-table-thead > tr > th {
                    background: #ffffff !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                    padding: 12px 16px !important;
                }
                .smart-prescription-table .ant-table-tbody > tr > td {
                    border-bottom: 1px solid #f8fafc !important;
                    padding: 14px 16px !important;
                }
                .smart-prescription-row {
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                .smart-prescription-row:hover > td {
                    background-color: #f8fafc !important;
                }
                .smart-prescription-row-selected > td {
                    background-color: #ecfdf5 !important;
                }
                .smart-prescription-row-selected:hover > td {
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
                        Quản lý Đơn thuốc
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                        Danh sách đơn thuốc đã kê, lời dặn sử dụng và chi tiết danh mục thuốc điều trị
                    </p>
                </div>

                {canPrescribe && (
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        size="large"
                        onClick={() => {
                            loadMedicines();
                            setIsCreateModalOpen(true);
                        }}
                        style={{
                            borderRadius: '8px',
                            fontWeight: 600,
                            boxShadow: '0 2px 6px rgba(66, 168, 116, 0.25)',
                        }}
                    >
                        Kê Đơn Thuốc Mới
                    </Button>
                )}
            </div>

            {/* BỐ CỤC CHÍNH: DANH SÁCH BÊN TRÁI + CHI TIẾT BÊN PHẢI */}
            <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* CỘT TRÁI: BẢNG DANH SÁCH ĐƠN THUỐC */}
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
                        className="smart-prescription-table"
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
                            selectedPrescription?.id === record.id
                                ? 'smart-prescription-row smart-prescription-row-selected'
                                : 'smart-prescription-row'
                        }
                        onRow={(record) => ({
                            onClick: () => setSelectedPrescription(record),
                        })}
                    />
                </div>

                {/* CỘT PHẢI: PANEL CHI TIẾT ĐƠN THUỐC (MỞ KHI BẤM VÀO ĐƠN THUỐC) */}
                {selectedPrescription && (
                    <div
                        style={{
                            width: '380px',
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
                                Chi tiết Đơn thuốc
                            </span>
                            <Button
                                type="text"
                                shape="circle"
                                size="small"
                                icon={<CloseOutlined style={{ fontSize: '12px', color: '#64748b' }} />}
                                onClick={() => setSelectedPrescription(null)}
                            />
                        </div>

                        {/* Phần đầu nổi bật */}
                        <div style={{ textAlign: 'center', padding: '4px 0 16px 0' }}>
                            <div
                                style={{
                                    width: '60px',
                                    height: '60px',
                                    borderRadius: '50%',
                                    backgroundColor: '#ecfdf5',
                                    color: '#2f855a',
                                    border: '2px solid #42a874',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '24px',
                                    marginBottom: '10px',
                                }}
                            >
                                <MedicineBoxOutlined />
                            </div>

                            <div style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a' }}>
                                Đơn thuốc #DT_{String(selectedPrescription.id).padStart(3, '0')}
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
                                    Mã Bệnh Án: #{selectedPrescription.medicalRecordId}
                                </Tag>
                            </div>
                        </div>

                        {/* Lời dặn chung */}
                        <div
                            style={{
                                borderTop: '1px solid #f1f5f9',
                                paddingTop: '14px',
                                marginBottom: '14px',
                            }}
                        >
                            <div
                                style={{
                                    color: '#64748b',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    marginBottom: '8px',
                                }}
                            >
                                <FileTextOutlined style={{ color: '#42a874' }} /> LỜI DẶN CHUNG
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
                                {selectedPrescription.instructions || 'Không có lời dặn chung'}
                            </div>
                        </div>

                        {/* Danh sách chi tiết thuốc kê */}
                        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '10px',
                                }}
                            >
                                <span
                                    style={{
                                        color: '#64748b',
                                        fontSize: '12.5px',
                                        fontWeight: 600,
                                    }}
                                >
                                    DANH SÁCH THUỐC KÊ
                                </span>
                                <span
                                    style={{
                                        fontSize: '12px',
                                        fontWeight: 600,
                                        color: '#2f855a',
                                        backgroundColor: '#ecfdf5',
                                        padding: '1px 8px',
                                        borderRadius: '10px',
                                    }}
                                >
                                    {selectedPrescription.details?.length || 0} thuốc
                                </span>
                            </div>

                            {selectedPrescription.details && selectedPrescription.details.length > 0 ? (
                                <div
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '10px',
                                        maxHeight: '340px',
                                        overflowY: 'auto',
                                    }}
                                >
                                    {selectedPrescription.details.map((item, idx) => (
                                        <div
                                            key={item.id || idx}
                                            style={{
                                                border: '1px solid #eef2f6',
                                                borderRadius: '10px',
                                                padding: '10px 12px',
                                                backgroundColor: '#fafcfb',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'flex-start',
                                                    gap: '8px',
                                                    marginBottom: '6px',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        fontWeight: 600,
                                                        fontSize: '13.5px',
                                                        color: '#0f172a',
                                                    }}
                                                >
                                                    {idx + 1}. {item.medicineName}
                                                </span>
                                                <Tag
                                                    style={{
                                                        margin: 0,
                                                        backgroundColor: '#ecfdf5',
                                                        color: '#059669',
                                                        border: 'none',
                                                        borderRadius: '8px',
                                                        fontWeight: 600,
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    SL: {item.quantity}
                                                </Tag>
                                            </div>

                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    fontSize: '12.5px',
                                                    color: '#64748b',
                                                    gap: '8px',
                                                }}
                                            >
                                                <span>Cách dùng: {item.dosage}</span>
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        color: '#475569',
                                                        fontWeight: 500,
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    <ClockCircleOutlined style={{ fontSize: '11px' }} />
                                                    {item.durationDays} ngày
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div
                                    style={{
                                        textAlign: 'center',
                                        padding: '20px',
                                        color: '#94a3b8',
                                        fontSize: '13px',
                                        backgroundColor: '#f8fafc',
                                        borderRadius: '8px',
                                    }}
                                >
                                    Đơn thuốc chưa có chi tiết thuốc
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Kê Đơn Thuốc */}
            <Modal
                title="Kê Đơn Thuốc"
                open={isCreateModalOpen}
                onCancel={() => setIsCreateModalOpen(false)}
                footer={null}
                width={800}
            >
                <Form form={form} layout="vertical" onFinish={handleCreate}>
                    <Form.Item
                        name="medicalRecordId"
                        label="Chọn Bệnh Án"
                        rules={[{ required: true, message: 'Vui lòng chọn Bệnh án' }]}
                    >
                        <Select
                            showSearch
                            placeholder="Gõ tên hoặc SĐT bệnh nhân để tìm bệnh án..."
                            filterOption={false}
                            onSearch={searchRecord}
                            notFoundContent={
                                fetchingRecords ? <Spin size="small" /> : 'Không tìm thấy bệnh án'
                            }
                            options={recordOptions}
                        />
                    </Form.Item>

                    <Form.Item name="instructions" label="Lời dặn chung">
                        <Input.TextArea rows={2} placeholder="Nhập hướng dẫn sử dụng thuốc tổng quát..." />
                    </Form.Item>

                    <div style={{ marginBottom: 12, fontWeight: 600, color: '#1e293b' }}>
                        Chi Tiết Thuốc Kê:
                    </div>
                    <Form.List name="details">
                        {(fields, { add, remove }) => (
                            <>
                                {fields.map(({ key, name, ...restField }) => (
                                    <Space
                                        key={key}
                                        style={{ display: 'flex', marginBottom: 8 }}
                                        align="baseline"
                                    >
                                        <Form.Item
                                            {...restField}
                                            name={[name, 'medicineId']}
                                            rules={[{ required: true, message: 'Chọn thuốc' }]}
                                        >
                                            <Select
                                                showSearch
                                                placeholder="Chọn Thuốc"
                                                options={medicineOptions}
                                                style={{ width: 250 }}
                                                filterOption={(input, option) =>
                                                    (option?.label ?? '')
                                                        .toLowerCase()
                                                        .includes(input.toLowerCase())
                                                }
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            {...restField}
                                            name={[name, 'quantity']}
                                            rules={[{ required: true, message: 'Số lượng' }]}
                                        >
                                            <InputNumber placeholder="SL" min={1} />
                                        </Form.Item>
                                        <Form.Item
                                            {...restField}
                                            name={[name, 'dosage']}
                                            rules={[{ required: true, message: 'Liều dùng' }]}
                                        >
                                            <Input
                                                placeholder="Cách dùng (VD: Ngày 2 viên)"
                                                style={{ width: 200 }}
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            {...restField}
                                            name={[name, 'durationDays']}
                                            rules={[{ required: true, message: 'Số ngày' }]}
                                        >
                                            <InputNumber placeholder="Số ngày" min={1} />
                                        </Form.Item>
                                        <MinusCircleOutlined
                                            onClick={() => remove(name)}
                                            style={{ color: '#dc2626', cursor: 'pointer' }}
                                        />
                                    </Space>
                                ))}
                                <Form.Item>
                                    <Button
                                        type="dashed"
                                        onClick={() => add()}
                                        block
                                        icon={<PlusOutlined />}
                                    >
                                        Thêm Thuốc Vào Đơn
                                    </Button>
                                </Form.Item>
                            </>
                        )}
                    </Form.List>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Button type="primary" htmlType="submit" block size="large">
                            Hoàn Tất Kê Đơn
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Prescriptions;