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
            return;
        }
        nameLabel.setText(user.getUsername());
        new Thread(() -> {
            try {
                byte[] imageData = API.getAvatar(user.getProfile_pic_url());
                Image img = ImageIO.read(new ByteArrayInputStream(imageData))
                        .getScaledInstance(100, 100, Image.SCALE_SMOOTH);
                SwingUtilities.invokeLater(() -> avatarLabel.setIcon(new ImageIcon(img)));
            } catch (Exception e) {
                SwingUtilities.invokeLater(() -> avatarLabel.setText("No image"));
            }
        }).start();
    }
}
