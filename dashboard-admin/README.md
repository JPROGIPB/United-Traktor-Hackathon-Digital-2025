# Dashboard Admin - Security Management System

A comprehensive React.js dashboard admin application for managing security access, employee data, visitor requests, notifications, camera feeds, and smart door controls.

## 🚀 Features

### 📊 Dashboard
- Real-time visitor statistics with interactive charts
- Line charts showing visitor trends over time
- Bar charts for weekly visitor data
- Doughnut charts for access status distribution
- Recent activity feed
- System status monitoring

### 🔐 Security Access Control
- Centralized security management hub
- Quick access to all security modules
- Real-time security event monitoring
- System status overview

### 👥 Employee Data Management
- Complete employee database management
- Add, edit, and delete employee records
- Search and filter functionality
- Access level management
- Department and position tracking

### 👤 Visitor Request Management
- Process visitor access requests
- Approve or deny requests with one click
- Detailed visitor information
- Request history tracking
- Bulk operations support

### 🔔 Notification System
- Real-time notification management
- Priority-based notification system
- Filter by type, priority, and read status
- Mark as read functionality
- Notification categories

### 📹 Camera Feed Monitoring
- Real-time camera monitoring
- Multiple camera support
- Single and quad view modes
- Motion detection alerts
- Recording controls
- Camera settings management

### 🚪 Smart Door Control
- Remote door lock/unlock functionality
- Access request approval/denial
- Real-time door status monitoring
- Battery level monitoring
- Access history tracking
- Emergency controls

## 🛠️ Technology Stack

- **Frontend Framework**: React.js 18.2.0
- **UI Framework**: Bootstrap 5.3.0
- **React Components**: React Bootstrap 2.8.0
- **Charts**: Chart.js 4.3.0 + React Chart.js 2 5.2.0
- **Routing**: React Router DOM 6.14.0
- **Icons**: Font Awesome 6.4.0
- **Styling**: Custom CSS with Bootstrap integration

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd dashboard-admin
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

## 🏗️ Project Structure

```
dashboard-admin/
├── public/
│   ├── index.html
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── Sidebar.js          # Navigation sidebar
│   │   ├── Dashboard.js        # Main dashboard with charts
│   │   ├── SecurityAccess.js   # Security control hub
│   │   ├── EmployeeData.js     # Employee management
│   │   ├── VisitorRequests.js  # Visitor request handling
│   │   ├── Notifications.js    # Notification system
│   │   ├── CameraFeed.js       # Camera monitoring
│   │   └── SmartDoorControl.js # Door control system
│   ├── App.js                  # Main application component
│   ├── App.css                 # Custom styles
│   └── index.js                # Application entry point
├── package.json
└── README.md
```

## 🎯 Key Features Explained

### Dashboard Analytics
- **Visitor Statistics**: Track total visitors, approved/denied requests, and pending approvals
- **Interactive Charts**: Visualize data trends with Chart.js integration
- **Real-time Updates**: Live data updates for current statistics

### Security Management
- **Centralized Control**: Single interface for all security operations
- **Module Integration**: Easy navigation between different security features
- **Event Monitoring**: Real-time security event tracking

### Employee Management
- **CRUD Operations**: Complete employee data management
- **Search & Filter**: Advanced search and filtering capabilities
- **Access Levels**: Manage different access permission levels
- **Form Validation**: Input validation and error handling

### Visitor Request System
- **Request Processing**: Streamlined approval/denial workflow
- **Detailed Information**: Complete visitor and purpose details
- **Status Tracking**: Monitor request status and history
- **Bulk Operations**: Handle multiple requests simultaneously

### Notification Center
- **Priority System**: High, medium, and low priority notifications
- **Category Filtering**: Filter by notification type and category
- **Read/Unread Management**: Track notification status
- **Real-time Updates**: Live notification feed

### Camera Monitoring
- **Multi-Camera Support**: Monitor multiple cameras simultaneously
- **Layout Options**: Single view and quad view modes
- **Motion Detection**: Real-time motion event alerts
- **Recording Controls**: Start/stop recording functionality
- **Settings Management**: Camera configuration options

### Smart Door Control
- **Remote Access**: Control doors from anywhere
- **Request Management**: Handle access requests in real-time
- **Status Monitoring**: Track door status and battery levels
- **Access History**: Complete audit trail of all access events
- **Emergency Controls**: Quick emergency unlock functionality

## 🎨 UI/UX Features

- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Modern Interface**: Clean and professional design
- **Intuitive Navigation**: Easy-to-use sidebar navigation
- **Interactive Elements**: Hover effects and smooth transitions
- **Color-coded Status**: Visual status indicators throughout the app
- **Loading States**: Proper loading indicators for better UX

## 🔧 Customization

### Styling
The application uses a combination of Bootstrap classes and custom CSS. You can customize the appearance by modifying:
- `src/App.css` - Main custom styles
- Bootstrap theme variables
- Component-specific styling

### Configuration
- Camera settings can be adjusted in the Camera Feed component
- Door access levels can be configured in the Smart Door Control
- Notification preferences can be set in the Notifications component

## 📱 Responsive Design

The application is fully responsive and works on:
- Desktop computers (1200px+)
- Tablets (768px - 1199px)
- Mobile devices (320px - 767px)

## 🔒 Security Features

- **Access Control**: Role-based access management
- **Audit Trail**: Complete logging of all actions
- **Real-time Monitoring**: Live security event tracking
- **Emergency Controls**: Quick response capabilities

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Deploy Options
- **Netlify**: Drag and drop the `build` folder
- **Vercel**: Connect your GitHub repository
- **AWS S3**: Upload the `build` folder to S3
- **Traditional Hosting**: Upload files to your web server

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🔄 Updates

The application is regularly updated with:
- New features and improvements
- Bug fixes and security patches
- Performance optimizations
- UI/UX enhancements

---

**Built with ❤️ using React.js and Bootstrap**
