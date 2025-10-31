package pccit.finalproject.javaclient.model;

import java.time.LocalDateTime;

public class User {
    private Integer user_id;         // INTEGER PRIMARY KEY AUTOINCREMENT
    private String username;         // TEXT NOT NULL UNIQUE
    private String password_hash;    // TEXT NOT NULL
    private String real_name;        // TEXT NOT NULL
    private String birthday;         // TEXT NOT NULL (YYYY-MM-DD)
    private String bio;              // TEXT
    private String profile_pic_url;  // TEXT
    private Integer is_admin;        // INTEGER NOT NULL DEFAULT 0
    private String role;
    private LocalDateTime registerTime;
    private String avatarPath;

    // 无参构造（便于序列化/反序列化）
    public User() {}

    // 全参构造（严格按表字段顺序）
    public User(Integer user_id, String username, String real_name,
                String birthday, String bio, String profile_pic_url, Integer is_admin) {
        this.user_id = user_id;
        this.username = username;
        this.real_name = real_name;
        this.birthday = birthday;
        this.bio = bio;
        this.profile_pic_url = profile_pic_url;
        this.is_admin = is_admin;
    }

    // Getter & Setter（名称与字段一致，便于严格映射）
    public Integer getUser_id() { return user_id; }
    public void setUser_id(Integer user_id) { this.user_id = user_id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getReal_name() { return real_name; }
    public void setReal_name(String real_name) { this.real_name = real_name; }

    public String getBirthday() { return birthday; }
    public void setBirthday(String birthday) { this.birthday = birthday; }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }

    public String getProfile_pic_url() { return profile_pic_url; }
    public void setProfile_pic_url(String profile_pic_url) { this.profile_pic_url = profile_pic_url; }

    public Integer getIs_admin() { return is_admin; }
    public void setIs_admin(Integer is_admin) { this.is_admin = is_admin; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public LocalDateTime getRegisterTime() { return registerTime; }
    public void setRegisterTime(LocalDateTime registerTime) { this.registerTime = registerTime; }

    public String getAvatarPath() { return avatarPath; }
    public void setAvatarPath(String avatarPath) { this.avatarPath = avatarPath; }
}
