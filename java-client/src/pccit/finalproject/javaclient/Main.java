package pccit.finalproject.javaclient;

import pccit.finalproject.javaclient.view.AdminApp;

import javax.swing.*;

public class Main {

    public static void main(String[] args) {
        System.out.println("Successfully started!");
        SwingUtilities.invokeLater(AdminApp::new);
    }
}
