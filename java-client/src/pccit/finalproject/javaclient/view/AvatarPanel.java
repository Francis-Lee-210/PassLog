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
    private volatile long requestSeq = 0; // 用于防止过期线程更新UI

    public AvatarPanel() {
        setLayout(new BorderLayout());
        nameLabel = new JLabel("", SwingConstants.CENTER);
        avatarLabel = new JLabel("", SwingConstants.CENTER);
        add(nameLabel, BorderLayout.NORTH);
        add(avatarLabel, BorderLayout.CENTER);
    }

    public void displayUser(User user) {
        long currentSeq = ++requestSeq; // 每次调用递增版本，后续线程仅在版本匹配时更新UI

        if (user == null) {
            SwingUtilities.invokeLater(() -> {
                nameLabel.setText("");
                avatarLabel.setIcon(null);
                avatarLabel.setText("");
            });
            return;
        }

        nameLabel.setText(user.getUsername());
        SwingUtilities.invokeLater(() -> {
            avatarLabel.setIcon(null);
            avatarLabel.setText("");
        });

        new Thread(() -> {
            try {
                byte[] imageData = API.getAvatar(user.getProfile_pic_url());
                Image img = ImageIO.read(new ByteArrayInputStream(imageData))
                        .getScaledInstance(100, 100, Image.SCALE_SMOOTH);

                // 只有当当前请求仍然有效时才更新UI
                if (currentSeq != requestSeq) return;
                SwingUtilities.invokeLater(() -> {
                    if (currentSeq != requestSeq) return;
                    avatarLabel.setIcon(new ImageIcon(img));
                    avatarLabel.setText("");
                });
            } catch (Exception e) {
                // 出错时也仅在请求仍有效时才显示错误
                if (currentSeq != requestSeq) return;
                SwingUtilities.invokeLater(() -> {
                    if (currentSeq != requestSeq) return;
                    avatarLabel.setIcon(null);
                    avatarLabel.setText("No image");
                });
            }
        }).start();
    }
}
