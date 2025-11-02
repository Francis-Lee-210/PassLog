package pccit.finalproject.javaclient.view;


import pccit.finalproject.javaclient.model.User;
import javax.swing.table.AbstractTableModel;
import java.util.ArrayList;
import java.util.List;

public class UserTableModel extends AbstractTableModel {
    private final String[] columns = {"ID", "Username", "Real Name", "Birthday", "Is Admin"};
    private List<User> users = new ArrayList<>();

    public void setUsers(List<User> users) {
        this.users = users;
        fireTableDataChanged();
    }

    public User getUserAt(int row) {
        return (row >= 0 && row < users.size()) ? users.get(row) : null;
    }

    public List<User> getUsers() {
        // 返回副本，避免外部直接修改内部列表导致状态不一致
        return new ArrayList<>(users);
    }

    public void removeUserAt(int row) {
        if (row >= 0 && row < users.size()) {
            users.remove(row);
            // 只通知删除的行，刷新更高效
            fireTableRowsDeleted(row, row);
        }
    }

    @Override public int getRowCount() { return users.size(); }
    @Override public int getColumnCount() { return columns.length; }
    @Override public String getColumnName(int column) { return columns[column]; }

    @Override
    public Object getValueAt(int rowIndex, int columnIndex) {
        User user = users.get(rowIndex);
        switch (columnIndex) {
            case 0: return user.getUser_id();
            case 1: return user.getUsername();
            case 2: return user.getReal_name();
            case 3: return user.getBirthday();
            case 4: return user.getIs_admin() == 1 ? "Yes" : "No";
            default: return "";
        }
    }
}

