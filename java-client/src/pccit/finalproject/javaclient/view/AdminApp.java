package pccit.finalproject.javaclient.view;

import pccit.finalproject.javaclient.controller.API;
import pccit.finalproject.javaclient.model.User;
import javax.swing.*;
import java.awt.*;
import java.awt.event.ActionEvent;
import java.util.List;

public class AdminApp extends JFrame {
    private JTextField usernameField;   //username输入框
    private JPasswordField passwordField;   // password输入框(隐藏输入)
    private JButton loginBtn, logoutBtn, deleteBtn;   // 登录、注销、删除user按钮
    private JTable userTable;   // user列表表格
    private UserTableModel tableModel;   // user列表表格模型
    private AvatarPanel avatarPanel;   // user头像面板

    public AdminApp() {
        setTitle("Admin Panel");   // 设置窗口标题为 "Admin Panel"
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);   // 设置关闭操作，点击窗口关闭按钮时退出程序
        setSize(800, 600);   // 设置窗口大小为 800x600 像素
        setLocationRelativeTo(null);   // 设置窗口居中显示
        initUI();   // 初始化用户界面
        setVisible(true);   // 设置窗口可见
    }

    //界面初始化
    private void initUI() {
        // 顶部面板 - 登录区域
        JPanel topPanel = new JPanel();
        topPanel.add(new JLabel("Username:"));
        usernameField = new JTextField(10);

        // 防止文本框在获得焦点时自动选中全部内容（macOS/Aqua LnF 常见行为）
        usernameField.addFocusListener(new java.awt.event.FocusAdapter() {
            @Override
            public void focusGained(java.awt.event.FocusEvent e) {
                // 清除选择，并将光标放到文本末尾
                usernameField.select(0, 0);
                usernameField.setCaretPosition(usernameField.getText().length());
            }
        });

        topPanel.add(usernameField);

        topPanel.add(new JLabel("Password:"));
        passwordField = new JPasswordField(10);
        topPanel.add(passwordField);

        loginBtn = new JButton("Login");
        logoutBtn = new JButton("Logout");
        deleteBtn = new JButton("Delete User");

        topPanel.add(loginBtn);
        topPanel.add(logoutBtn);
        topPanel.add(deleteBtn);

        // 中央区域 - 用户表格和头像面板
        tableModel = new UserTableModel();
        userTable = new JTable(tableModel);  // JTable 不直接接收 List<User> ，它依赖AbstractTableModel来获取数据和列配置
        userTable.setSelectionMode(ListSelectionModel.SINGLE_SELECTION); // 仅允许单选
        avatarPanel = new AvatarPanel();

        JSplitPane splitPane = new JSplitPane(JSplitPane.HORIZONTAL_SPLIT,
                new JScrollPane(userTable), avatarPanel);
        splitPane.setDividerLocation(500);

        // 布局设置
        add(topPanel, BorderLayout.NORTH);
        add(splitPane, BorderLayout.CENTER);

        // 初始状态设置
        logoutBtn.setEnabled(false);
        deleteBtn.setEnabled(false);

        // 事件监听器
        loginBtn.addActionListener(this::onLogin);
        logoutBtn.addActionListener(this::onLogout);
        deleteBtn.addActionListener(this::onDelete);
        userTable.getSelectionModel().addListSelectionListener(e -> onUserSelect());
    }

    // 登录事件处理
    private void onLogin(ActionEvent e) {
        String username = usernameField.getText();
        String password = new String(passwordField.getPassword());
        if (API.login(username, password)) {
            try {
                List<User> users = API.getAllUsers();
                tableModel.setUsers(users);
                loginBtn.setEnabled(false);
                logoutBtn.setEnabled(true);
                deleteBtn.setEnabled(false);
            } catch (Exception ex) {
                JOptionPane.showMessageDialog(this, "Login success but failed to load users");
                // 失败时自动登出：清空token并重置UI
                onLogout(null);
            }
        } else {
            JOptionPane.showMessageDialog(this, "Invalid credentials or not admin");
            // 失败时自动登出：清空token并重置UI
            onLogout(null);
        }
    }

    // 登出事件处理
    private void onLogout(ActionEvent e) {
        API.logout();
        tableModel.setUsers(List.of());
        avatarPanel.displayUser(null);
        loginBtn.setEnabled(true);
        logoutBtn.setEnabled(false);
        deleteBtn.setEnabled(false);
        // 清除整个窗口的焦点拥有者，让界面上看起来没有任何控件被选中
        clearFocusOwner();
    }

    // 删除用户事件处理
    private void onDelete(ActionEvent e) {
        int row = userTable.getSelectedRow();
        if (row >= 0) {
            User user = tableModel.getUserAt(row);
            if (user != null && JOptionPane.showConfirmDialog(this, "Delete user " + user.getUsername() + "?") == 0) {
                if (API.deleteUser(user.getUser_id())) {
                    // 如果未来启用排序：int modelRow = userTable.convertRowIndexToModel(row);
                    tableModel.removeUserAt(row);
                    avatarPanel.displayUser(null);
                    userTable.clearSelection();     // 清除选中行
                    deleteBtn.setEnabled(false);    // 删除后禁用按钮
                    // 删除后清除焦点，避免任何控件被选中显示
                    clearFocusOwner();
                }
            }
        }
    }

    // 用户选择事件处理：用户在table中选择不同行，右侧头像更新
    private void onUserSelect() {
        deleteBtn.setEnabled(userTable.getSelectedRowCount() == 1); // 仅当选中一行时可用
        int row = userTable.getSelectedRow();
        if (row >= 0) {
            avatarPanel.displayUser(tableModel.getUserAt(row));
        } else {
            avatarPanel.displayUser(null);
        }
    }

    // 帮助方法：清除当前窗口的焦点拥有者
    private void clearFocusOwner() {
        SwingUtilities.invokeLater(() ->
                KeyboardFocusManager.getCurrentKeyboardFocusManager().clearGlobalFocusOwner()
        );
    }

}
