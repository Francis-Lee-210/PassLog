package pccit.finalproject.javaclient.view;

import pccit.finalproject.javaclient.controller.API;
import pccit.finalproject.javaclient.model.User;
import javax.swing.*;
import java.awt.*;
import java.io.ByteArrayInputStream;
import javax.imageio.ImageIO;

public class AvatarPanel extends JPanel {
    private JLabel nameLabel;
    private JLabel avatarLabel;

    public AvatarPanel() {
        setLayout(new BorderLayout());
        nameLabel = new JLabel("", SwingConstants.CENTER);
        avatarLabel = new JLabel("", SwingConstants.CENTER);
        add(nameLabel, BorderLayout.NORTH);
        add(avatarLabel, BorderLayout.CENTER);
    }

    public void displayUser(User user) {
        if (user == null) {
            nameLabel.setText("");
            avatarLabel.setIcon(null);
            avatarLabel.setText("");
            return;
        }
        nameLabel.setText(user.getUsername());
        // 在开始加载前清除avatarLabel的所有内容
        SwingUtilities.invokeLater(() -> {
            avatarLabel.setIcon(null);
            avatarLabel.setText("");
        });
        new Thread(() -> {
            try {
                byte[] imageData = API.getAvatar(user.getProfile_pic_url());
                Image img = ImageIO.read(new ByteArrayInputStream(imageData))
                        .getScaledInstance(100, 100, Image.SCALE_SMOOTH);
                SwingUtilities.invokeLater(() -> {
                    avatarLabel.setIcon(new ImageIcon(img));
                    avatarLabel.setText(""); // 确保没有文本
                });
            } catch (Exception e) {
                SwingUtilities.invokeLater(() -> {
                    avatarLabel.setIcon(null); // 确保没有图标
                    avatarLabel.setText("No image");
                });
            }
        }).start();
    }
}
