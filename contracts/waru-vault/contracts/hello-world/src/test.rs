#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::Address as _,
    token::{Client as TokenClient, StellarAssetClient},
    Address, Env, String,
};

#[test]
fn test_full_waru_flow() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let sponsor = Address::generate(&env);
    let farmer = Address::generate(&env);
    let token_admin = Address::generate(&env);

    let token_contract = env.register_stellar_asset_contract_v2(token_admin);
    let token_addr = token_contract.address();
    let token_client = TokenClient::new(&env, &token_addr);
    let token_sac = StellarAssetClient::new(&env, &token_addr);

    token_sac.mint(&sponsor, &10_000_000_000);

    let contract_id = env.register(WaruVault, ());
    let client = WaruVaultClient::new(&env, &contract_id);
    client.initialize(&admin, &token_addr);

    let vault_bal = client.fund_vault(&sponsor, &5_000_000_000);
    assert_eq!(vault_bal, 5_000_000_000);

    let plot_id = String::from_str(&env, "ICA-PARC-01");
    let evidence_hash = String::from_str(&env, "e3b0c44298fc1c149afbf4c8996fb924");
    let milestone_id =
        client.record_and_payout(&farmer, &plot_id, &1_250, &500_000_000, &evidence_hash);

    assert_eq!(milestone_id, 1);
    assert_eq!(token_client.balance(&farmer), 500_000_000);

    let stats = client.get_stats();
    assert_eq!(stats.vault_balance, 4_500_000_000);
    assert_eq!(stats.total_liters_saved, 1_250);
    assert_eq!(stats.total_paid, 500_000_000);
    assert_eq!(stats.milestone_count, 1);

    let record = client.get_milestone(&1);
    assert_eq!(record.farmer, farmer);
    assert_eq!(record.liters_saved, 1_250);
    assert_eq!(record.evidence_hash, evidence_hash);
}

#[test]
fn test_insufficient_vault_balance_fails() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let farmer = Address::generate(&env);
    let token_admin = Address::generate(&env);

    let token_contract = env.register_stellar_asset_contract_v2(token_admin);
    let contract_id = env.register(WaruVault, ());
    let client = WaruVaultClient::new(&env, &contract_id);
    client.initialize(&admin, &token_contract.address());

    let res = client.try_record_and_payout(
        &farmer,
        &String::from_str(&env, "ICA-PARC-01"),
        &800,
        &100_000_000,
        &String::from_str(&env, "abc123"),
    );

    assert!(res.is_err());
}
