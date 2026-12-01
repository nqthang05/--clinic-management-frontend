import React, { useState, useContext } from 'react';
import { Layout, Menu, Button, Modal, Avatar, ConfigProvider } from 'antd';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
    DashboardOutlined,
    TeamOutlined,
    UserOutlined,
    MedicineBoxOutlined,
    FileTextOutlined,
    LogoutOutlined,
    SolutionOutlined,
    DollarOutlined,
    CalendarOutlined,
    HeartFilled,
    CloseOutlined,
} from '@ant-design/icons';

const { Header, Sider, Content } = Layout;

const MainLayout = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

    // Chuyển mã Role sang tiếng Việt hiển thị trên giao diện
    const getRoleLabel = (role) => {
        switch (role) {
            case 'ROLE_ADMIN':
                return 'Quản trị viên';
            case 'ROLE_DOCTOR':
                return 'Bác sĩ';
            case 'ROLE_RECEPTIONIST':
                return 'Lễ tân';
            default:
                return role || 'Nhân viên';
        }
    };

    // Tiêu đề động trên thanh Header theo từng trang
    const getPageTitle = (pathname) => {
        const titles = {
            '/': 'Báo cáo & Thống kê (Analytics)',
            '/patients': 'Quản lý Bệnh nhân',
            '/appointments': 'Quản lý Lịch hẹn',
            '/users': 'Tài khoản nhân sự',
            '/doctors': 'Đội ngũ Bác sĩ',
            '/medicines': 'Kho thuốc & Vật tư',
            '/medical-records': 'Hồ sơ Bệnh án',
            '/prescriptions': 'Quản lý Đơn thuốc',
            '/invoices': 'Quản lý Hóa đơn',
        };
        return titles[pathname] || 'Hệ thống Quản lý Phòng khám';
    };

    // ==========================================
    // LỌC MENU DỰA TRÊN QUYỀN (ROLE) CỦA USER
    // ==========================================
    const getMenuItems = () => {
        const items = [];

        // 1. DASHBOARD: Chỉ Admin và Lễ tân
        if (user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_RECEPTIONIST') {
            items.push({
                key: '/',
                icon: <DashboardOutlined />,
                label: 'Báo cáo & Thống kê',
            });
        }

        // 2. CHUNG: Tất cả các vai trò
        items.push({
            key: '/patients',
            icon: <UserOutlined />,
            label: 'Bệnh nhân',
        });
        items.push({
            key: '/appointments',
            icon: <CalendarOutlined />,
            label: 'Lịch hẹn',
        });

        // 3. CHUYÊN MÔN: Admin và Bác sĩ
        if (user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_DOCTOR') {
            items.push({
                key: '/medical-records',
                icon: <FileTextOutlined />,
                label: 'Bệnh án',
            });
            items.push({
                key: '/prescriptions',
                icon: <MedicineBoxOutlined />,
                label: 'Đơn thuốc',
            });
        }

        // 4. THU CHI: Admin và Lễ tân
        if (user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_RECEPTIONIST') {
            items.push({
                key: '/invoices',
                icon: <DollarOutlined />,
                label: 'Hóa đơn',
            });
        }

        // 5. ADMIN: Nhóm Quản trị hệ thống
        if (user?.role === 'ROLE_ADMIN') {
            items.push({
                type: 'group',
                label: (
                    <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', letterSpacing: '0.5px' }}>
                        QUẢN TRỊ HỆ THỐNG
                    </span>
                ),
                children: [
                    { key: '/users', icon: <TeamOutlined />, label: 'Tài khoản nhân sự' },
                    { key: '/doctors', icon: <SolutionOutlined />, label: 'Bác sĩ' },
                    { key: '/medicines', icon: <MedicineBoxOutlined />, label: 'Kho thuốc' },
                ],
            });
        }

        return items;
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const userInitial = user?.username ? user.username.charAt(0).toUpperCase() : 'U';

    return (
        <Layout style={{ minHeight: '100vh', background: '#f4f7f9' }}>
            {/* THANH MENU BÊN TRÁI (NỀN TRẮNG - XANH NGỌC) */}
            <Sider
                theme="light"
                width={250}
                style={{
                    height: '100vh',
                    position: 'fixed',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    backgroundColor: '#ffffff',
                    borderRight: '1px solid #e8eef3',
                    zIndex: 100,
                }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    {/* LOGO THƯƠNG HIỆU */}
                    <div
                        onClick={() => navigate('/')}
                        style={{
                            height: '64px',
                            padding: '0 20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            borderBottom: '1px solid #f1f5f9',
                            cursor: 'pointer',
                        }}
                    >
                        <div
                            style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '9px',
                                background: 'linear-gradient(135deg, #42a874 0%, #2f855a 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#ffffff',
                                fontSize: '17px',
                                boxShadow: '0 2px 6px rgba(66, 168, 116, 0.35)',
                            }}
                        >
                            <HeartFilled />
                        </div>
                        <span
                            style={{
                                fontSize: '20px',
                                fontWeight: 700,
                                color: '#1e293b',
                                letterSpacing: '-0.3px',
                            }}
                        >
                            Smart<span style={{ color: '#42a874' }}>Clinic</span>
                        </span>
                    </div>

                    {/* DANH SÁCH MENU */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '12px 10px' }}>
                        <ConfigProvider
                            theme={{
                                components: {
                                    Menu: {
                                        itemBg: 'transparent',
                                        itemColor: '#475569',
                                        itemHoverBg: '#f0fdf4',
                                        itemHoverColor: '#2f855a',
                                        itemSelectedBg: '#42a874',
                                        itemSelectedColor: '#ffffff',
                                        itemBorderRadius: 8,
                                        itemMarginBlock: 4,
                                        itemMarginInline: 4,
                                        iconSize: 16,
                                    },
                                },
                            }}
                        >
                            <Menu
                                className="smart-sidebar-menu"
                                theme="light"
                                mode="inline"
                                selectedKeys={[location.pathname]}
                                items={getMenuItems()}
                                onClick={({ key }) => navigate(key)}
                                style={{ borderRight: 'none' }}
                            />
                        </ConfigProvider>
                    </div>

                    {/* THÔNG TIN TÀI KHOẢN & NÚT ĐĂNG XUẤT Ở ĐÁY MENU */}
                    <div
                        style={{
                            padding: '16px',
                            borderTop: '1px solid #f1f5f9',
                            backgroundColor: '#ffffff',
                        }}
                    >
                        <div style={{ marginBottom: '12px', paddingLeft: '4px' }}>
                            <div style={{ fontWeight: 600, fontSize: '14px', color: '#1e293b' }}>
                                {user?.username}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>
                                Vai trò:{' '}
                                <span style={{ color: '#42a874', fontWeight: 500 }}>
                                    {getRoleLabel(user?.role)}
                                </span>
                            </div>
                        </div>

                        <Button
                            block
                            icon={<LogoutOutlined />}
                            className="logout-soft-btn"
                            onClick={() => setIsLogoutModalOpen(true)}
                            style={{
                                height: '38px',
                                borderRadius: '8px',
                                backgroundColor: '#fef2f2',
                                borderColor: '#fecaca',
                                color: '#dc2626',
                                fontWeight: 500,
                            }}
                        >
                            Đăng xuất
                        </Button>
                    </div>
                </div>
            </Sider>

            {/* KHU VỰC NỘI DUNG BÊN PHẢI */}
            <Layout style={{ marginLeft: 250, background: '#f4f7f9' }}>
                {/* HEADER */}
                <Header
                    style={{
                        background: '#ffffff',
                        padding: '0 28px',
                        height: '64px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        position: 'sticky',
                        top: 0,
                        zIndex: 99,
                        borderBottom: '1px solid #e8eef3',
                    }}
                >
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b' }}>
                        {getPageTitle(location.pathname)}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ textAlign: 'right', lineHeight: '1.3' }}>
                            <div style={{ fontWeight: 600, fontSize: '14px', color: '#1e293b' }}>
                                {user?.username}
                            </div>
                            <div style={{ fontSize: '12px', color: '#42a874', fontWeight: 500 }}>
                                {getRoleLabel(user?.role)}
                            </div>
                        </div>
                        <Avatar
                            size={38}
                            style={{
                                backgroundColor: '#42a874',
                                color: '#ffffff',
                                fontWeight: 700,
                                fontSize: '15px',
                            }}
                        >
                            {userInitial}
                        </Avatar>
                    </div>
                </Header>

                {/* NỘI DUNG CHÍNH */}
                <Content style={{ margin: '24px', overflow: 'initial' }}>
                    <div
                        style={{
                            padding: '24px',
                            background: '#ffffff',
                            borderRadius: '12px',
                            minHeight: 'calc(100vh - 112px)',
                            border: '1px solid #e8eef3',
                            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
                        }}
                    >
                        <Outlet />
                    </div>
                </Content>
            </Layout>

            {/* MODAL XÁC NHẬN ĐĂNG XUẤT GIỮA MÀN HÌNH */}
            <Modal
                open={isLogoutModalOpen}
                onCancel={() => setIsLogoutModalOpen(false)}
                footer={null}
                closable={false}
                centered
                width={400}
                styles={{
                    content: {
                        borderRadius: '16px',
                        padding: '24px',
                        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.12)',
                    },
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '-8px' }}>
                    <Button
                        type="text"
                        shape="circle"
                        size="small"
                        icon={<CloseOutlined style={{ fontSize: '12px', color: '#94a3b8' }} />}
                        onClick={() => setIsLogoutModalOpen(false)}
                    />
                </div>

                <div style={{ textAlign: 'center', padding: '4px 8px 6px 8px' }}>
                    <div
                        style={{
                            width: '62px',
                            height: '62px',
                            borderRadius: '50%',
                            backgroundColor: '#fef2f2',
                            border: '2px solid #fecaca',
                            color: '#dc2626',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '24px',
                            marginBottom: '16px',
                        }}
                    >
                        <LogoutOutlined />
                    </div>

                    <h3
                        style={{
                            fontSize: '18px',
                            fontWeight: 700,
                            color: '#0f172a',
                            margin: '0 0 8px 0',
                        }}
                    >
                        Xác nhận đăng xuất
                    </h3>

                    <p
                        style={{
                            fontSize: '13.5px',
                            color: '#64748b',
                            lineHeight: '1.55',
                            margin: '0 0 24px 0',
                        }}
                    >
                        Bạn có chắc chắn muốn đăng xuất khỏi hệ thống <strong>SmartClinic</strong> không?
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <Button
                            onClick={() => setIsLogoutModalOpen(false)}
                            style={{
                                height: '40px',
                                borderRadius: '10px',
                                backgroundColor: '#f8fafc',
                                borderColor: '#e2e8f0',
                                color: '#334155',
                                fontWeight: 600,
                            }}
                        >
                            Hủy
                        </Button>

                        <Button
                            type="primary"
                            icon={<LogoutOutlined />}
                            onClick={() => {
                                setIsLogoutModalOpen(false);
                                handleLogout();
                            }}
                            style={{
                                height: '40px',
                                borderRadius: '10px',
                                fontWeight: 600,
                                boxShadow: '0 2px 6px rgba(66, 168, 116, 0.25)',
                            }}
                        >
                            Đăng xuất
                        </Button>
                    </div>
                </div>
            </Modal>
        </Layout>
    );
};

export default MainLayout;